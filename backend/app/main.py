from fastapi import FastAPI, File, UploadFile, HTTPException, Response, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse, JSONResponse
from pymongo import MongoClient
from ultralytics import YOLO
import cv2
import os
from datetime import datetime, timedelta
import numpy as np
from tracking_utils import SimpleTracker
import threading
import time
import schedule
import subprocess
import sys

app = FastAPI()

# Allow CORS for frontend demo
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
mongo_client = MongoClient("mongodb://localhost:27017/")
db = mongo_client["wildlife_monitoring"]

# Two separate collections for normal and abnormal events
normal_events_collection = db["normal_events"]
abnormal_events_collection = db["abnormal_events"]

# Load YOLOv8 model (COCO pre-trained)
model = YOLO('yolov8n.pt')  # Use yolov8n for speed in demo

EVENT_IMG_DIR = os.path.join(os.path.dirname(__file__), 'event_images')
LIVE_IMG_DIR = os.path.join(os.path.dirname(__file__), 'live_images')
os.makedirs(EVENT_IMG_DIR, exist_ok=True)
os.makedirs(LIVE_IMG_DIR, exist_ok=True)

# Store live events in memory (last 30 events)
live_events = []
live_events_lock = threading.Lock()

# Store latest GPS coordinates from frontend
latest_gps = {'lat': None, 'lng': None}

# Backend live detection enable/disable flag - DEFAULT: OFF (user must enable)
live_enabled = {'value': False}

# Demo mode flag - generates test frames with mock detections
demo_mode = {'enabled': False}

def set_latest_gps(lat, lng):
    latest_gps['lat'] = lat
    latest_gps['lng'] = lng

def get_latest_gps():
    return latest_gps['lat'], latest_gps['lng']

def is_abnormal_event(behavior, class_name):
    """Determine if an event is abnormal based on behavior and class"""
    abnormal_behaviors = ['No movement', 'Possible limping']
    abnormal_classes = ['person', 'gun', 'knife']
    
    # Check if behavior is abnormal
    if behavior in abnormal_behaviors:
        return True
    
    # Check if class is abnormal (poacher/threat)
    if class_name.lower() in abnormal_classes:
        return True
    
    return False

def generate_demo_frame(frame_idx):
    """Generate a synthetic frame for demo mode with mock detections"""
    # Create a background frame (wildlife scene simulation)
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 50  # Dark greenish background
    
    # Add some landscape features
    cv2.rectangle(frame, (0, 0), (640, 200), (34, 139, 34), -1)  # Sky (green tinted)
    cv2.rectangle(frame, (0, 200), (640, 480), (70, 70, 50), -1)  # Ground
    
    # Add some trees/bushes
    for i in range(5):
        x = (i * 120 + frame_idx % 60) % 640
        cv2.circle(frame, (x, 150), 40, (0, 100, 0), -1)
    
    # Simulate moving animals with frame-based animation
    mock_detections = []
    
    # Animal 1: Moving deer
    deer_x = int(150 + (frame_idx * 2) % 400)
    deer_y = 250
    if 0 <= deer_x <= 640:
        cv2.rectangle(frame, (deer_x - 20, deer_y - 30), (deer_x + 20, deer_y + 30), (0, 200, 100), 2)
        cv2.putText(frame, "deer 0.92", (deer_x - 20, deer_y - 40), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
        mock_detections.append(("deer", 0.92))
    
    # Animal 2: Bird (intermittent)
    if frame_idx % 5 == 0:
        bird_x = int(300 + 50 * np.sin(frame_idx * 0.1))
        bird_y = int(100 + 30 * np.cos(frame_idx * 0.15))
        cv2.rectangle(frame, (bird_x - 15, bird_y - 10), (bird_x + 15, bird_y + 10), (100, 100, 200), 2)
        cv2.putText(frame, "bird 0.88", (bird_x - 15, bird_y - 20), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
        mock_detections.append(("bird", 0.88))
    
    # Animal 3: Elephant (every 30 frames)
    if frame_idx % 30 == 0:
        elephant_x = int(500 + frame_idx % 80)
        elephant_y = 320
        cv2.rectangle(frame, (elephant_x - 40, elephant_y - 50), (elephant_x + 40, elephant_y + 50), (150, 100, 50), 2)
        cv2.putText(frame, "elephant 0.85", (elephant_x - 40, elephant_y - 60), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
        mock_detections.append(("elephant", 0.85))
    
    # Add info overlay
    cv2.putText(frame, f"DEMO MODE | Frame: {frame_idx}", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
    cv2.putText(frame, f"Detections: {len(mock_detections)}", (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 100), 1)
    
    return frame, mock_detections

def cleanup_old_normal_events():
    """Clean up normal events older than 24 hours"""
    try:
        cutoff_time = datetime.now() - timedelta(hours=24)
        result = normal_events_collection.delete_many({
            "timestamp": {"$lt": cutoff_time.isoformat()}
        })
        print(f"[CLEANUP] Removed {result.deleted_count} old normal events")
        
        # Also clean up old event images
        cleanup_old_images()
    except Exception as e:
        print(f"[ERROR] Failed to cleanup old normal events: {e}")

def cleanup_old_images():
    """Clean up event images that are no longer referenced in the database"""
    try:
        # Get all event IDs from both collections
        normal_event_ids = set()
        abnormal_event_ids = set()
        
        for event in normal_events_collection.find({}, {"_id": 1}):
            normal_event_ids.add(str(event["_id"]))
        
        for event in abnormal_events_collection.find({}, {"_id": 1}):
            abnormal_event_ids.add(str(event["_id"]))
        
        all_event_ids = normal_event_ids.union(abnormal_event_ids)
        
        # Check event_images directory
        if os.path.exists(EVENT_IMG_DIR):
            for filename in os.listdir(EVENT_IMG_DIR):
                if filename.endswith('.jpg'):
                    event_id = filename.replace('.jpg', '')
                    if event_id not in all_event_ids:
                        img_path = os.path.join(EVENT_IMG_DIR, filename)
                        os.remove(img_path)
                        print(f"[CLEANUP] Removed orphaned image: {filename}")
    except Exception as e:
        print(f"[ERROR] Failed to cleanup old images: {e}")

def start_cleanup_scheduler():
    """Start the background scheduler for automatic cleanup"""
    def run_scheduler():
        schedule.every().hour.do(cleanup_old_normal_events)
        while True:
            schedule.run_pending()
            time.sleep(3600)  # Check every hour
    
    cleanup_thread = threading.Thread(target=run_scheduler, daemon=True)
    cleanup_thread.start()
    print("[INFO] Started automatic cleanup scheduler for normal events")

# Start the cleanup scheduler
start_cleanup_scheduler()

@app.post("/upload")
async def upload_video(file: UploadFile = File(...)):
    try:
        video_path = f"temp_{datetime.now().strftime('%Y%m%d%H%M%S')}.mp4"
        with open(video_path, "wb") as buffer:
            buffer.write(await file.read())
        
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise HTTPException(status_code=400, detail="Could not open video file")
        
        # Get video properties
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        duration = total_frames / fps if fps > 0 else 0
        
        print(f"[INFO] Processing video: {total_frames} frames, {fps:.2f} fps, {duration:.2f}s duration")
        
        frame_idx = 0
        events = []
        tracker = SimpleTracker()
        
        # Process every 10th frame for better performance with large videos
        frame_skip = 10 if total_frames > 1000 else 5
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            if frame_idx % frame_skip == 0:  # Process every Nth frame for better performance
                try:
                    results = model(frame)
                    detections = []
                    for box in results[0].boxes:
                        cls_id = int(box.cls[0])
                        conf = float(box.conf[0])
                        xyxy = box.xyxy[0].cpu().numpy().astype(int)
                        bbox = [int(xyxy[0]), int(xyxy[1]), int(xyxy[2]), int(xyxy[3])]
                        if conf > 0.5:
                            detections.append({
                                'bbox': bbox,
                                'class_id': cls_id,
                                'conf': conf,
                                'crop': frame[bbox[1]:bbox[3], bbox[0]:bbox[2]].copy() if bbox[2]>bbox[0] and bbox[3]>bbox[1] else None
                            })
                    
                    tracks = tracker.update(detections, frame_idx)
                    behavior_flags = tracker.get_behavior_flags()
                    
                    # Save events for each track
                    for tid, t in tracks.items():
                        behavior = behavior_flags.get(tid, 'Normal')
                        class_name = model.names[t['class_id']]
                        
                        event = {
                            "timestamp": datetime.now().isoformat(),
                            "frame": frame_idx,
                            "track_id": tid,
                            "class_id": t['class_id'],
                            "class_name": class_name,
                            "confidence": t['conf'],
                            "bbox": t['bbox'],
                            "behavior": behavior
                        }
                        
                        # Determine which collection to use
                        is_abnormal = is_abnormal_event(behavior, class_name)
                        target_collection = abnormal_events_collection if is_abnormal else normal_events_collection
                        
                        # Save event first to get inserted_id
                        result = target_collection.insert_one(event)
                        event_id = str(result.inserted_id)
                        
                        # Save image crop if available
                        for det in detections:
                            if det['bbox'] == t['bbox'] and det['crop'] is not None:
                                img_path = os.path.join(EVENT_IMG_DIR, f"{event_id}.jpg")
                                cv2.imwrite(img_path, det['crop'])
                                event['img_path'] = f"/event_image/{event_id}"
                                target_collection.update_one({'_id': result.inserted_id}, {"$set": {"img_path": event['img_path']}})
                                break
                        events.append(event)
                        
                except Exception as e:
                    print(f"[WARNING] Error processing frame {frame_idx}: {e}")
                    continue
                    
            frame_idx += 1
            
            # Progress feedback for long videos
            if frame_idx % 100 == 0:
                progress = (frame_idx / total_frames) * 100
                print(f"[INFO] Processing progress: {progress:.1f}% ({frame_idx}/{total_frames} frames)")
        
        cap.release()
        os.remove(video_path)
        
        print(f"[INFO] Video processing completed. Events detected: {len(events)}")
        return {
            "message": f"Video processed successfully. Processed {frame_idx} frames with {frame_skip}x frame skipping for performance.",
            "events_detected": len(events),
            "frames_processed": frame_idx,
            "total_frames": total_frames,
            "video_duration": f"{duration:.2f}s"
        }
        
    except Exception as e:
        print(f"[ERROR] Video upload failed: {e}")
        # Clean up temp file if it exists
        if 'video_path' in locals() and os.path.exists(video_path):
            os.remove(video_path)
        raise HTTPException(status_code=500, detail=f"Video processing failed: {str(e)}")

@app.get("/events")
def get_events(limit: int = 100):
    """Get up to the latest `limit` events from both normal and abnormal collections"""
    normal_events = list(normal_events_collection.find().sort("_id", -1).limit(limit))
    abnormal_events = list(abnormal_events_collection.find().sort("_id", -1).limit(limit))
    all_events = normal_events + abnormal_events
    all_events.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    for e in all_events:
        e["_id"] = str(e["_id"])
    return {"events": all_events[:limit]}

@app.get("/normal_events")
def get_normal_events():
    """Get only normal events"""
    events = list(normal_events_collection.find().sort("_id", -1))
    for e in events:
        e["_id"] = str(e["_id"])
    return {"events": events}

@app.get("/abnormal_events")
def get_abnormal_events():
    """Get only abnormal events"""
    events = list(abnormal_events_collection.find().sort("_id", -1))
    for e in events:
        e["_id"] = str(e["_id"])
    return {"events": events}

@app.get("/event_image/{event_id}")
def get_event_image(event_id: str):
    img_path = os.path.join(EVENT_IMG_DIR, f"{event_id}.jpg")
    if os.path.exists(img_path):
        return FileResponse(img_path, media_type="image/jpeg")
    return HTTPException(status_code=404, detail="Image not found")

@app.post("/set_gps")
def set_gps(lat: float = Query(...), lng: float = Query(...)):
    set_latest_gps(lat, lng)
    return {"status": "ok", "lat": lat, "lng": lng}

@app.post("/set_live_enabled")
def set_live_enabled(enabled: bool = Query(...)):
    live_enabled['value'] = enabled
    return {"status": "ok", "live_enabled": enabled}

@app.post("/toggle_demo_mode")
def toggle_demo_mode(force_demo: bool = Query(None)):
    """Toggle demo mode or force it on/off"""
    if force_demo is not None:
        demo_mode['enabled'] = force_demo
    else:
        demo_mode['enabled'] = not demo_mode['enabled']
    
    status = "ENABLED - Generating synthetic frames" if demo_mode['enabled'] else "DISABLED - Using real camera"
    print(f"[INFO] Demo mode {status}")
    return {"status": "ok", "demo_mode": demo_mode['enabled'], "message": status}

@app.get("/live_stream")
def live_stream():
    def gen():
        if not live_enabled['value']:
            blank = np.ones((360, 640, 3), dtype=np.uint8) * 220
            cv2.putText(blank, "Live Detection Disabled", (50, 180), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (100,100,100), 3)
            _, jpeg = cv2.imencode('.jpg', blank)
            for _ in range(5):
                yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + jpeg[1].tobytes() + b'\r\n')
            return
        
        cap = None
        retry_count = 0
        max_retries = 5
        
        while retry_count < max_retries and live_enabled['value']:
            try:
                cap = cv2.VideoCapture(0)
                if not cap.isOpened():
                    print(f"[WARNING] Could not open camera. Retrying... ({retry_count + 1}/{max_retries})")
                    retry_count += 1
                    time.sleep(1)
                    continue
                
                print("[INFO] Camera opened successfully for live detection.")
                retry_count = 0  # Reset retry count on successful open
                frame_count = 0
                stream_error_count = 0
                max_stream_errors = 10
                
                while live_enabled['value'] and stream_error_count < max_stream_errors:
                    try:
                        ret, frame = cap.read()
                        if not ret:
                            stream_error_count += 1
                            print(f"[WARNING] Failed to read frame from camera ({stream_error_count}/{max_stream_errors})")
                            time.sleep(0.5)
                            continue
                        
                        stream_error_count = 0  # Reset error count on successful read
                        
                        # Optional: Run YOLO detection with error handling
                        try:
                            if model is not None:
                                results = model(frame, verbose=False)
                                
                                if results and len(results) > 0 and results[0].boxes is not None:
                                    boxes = results[0].boxes
                                    if len(boxes) > 0:
                                        for box in boxes:
                                            cls_id = int(box.cls[0])
                                            conf = float(box.conf[0])
                                            xyxy = box.xyxy[0].cpu().numpy().astype(int)
                                            bbox = [int(xyxy[0]), int(xyxy[1]), int(xyxy[2]), int(xyxy[3])]
                                            
                                            if conf > 0.5:
                                                label = f"{model.names[cls_id]} {conf:.2f}"
                                                cv2.rectangle(frame, (bbox[0], bbox[1]), (bbox[2], bbox[3]), (0,255,0), 2)
                                                cv2.putText(frame, label, (bbox[0], bbox[1]-10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0,255,0), 2)
                                                crop = frame[bbox[1]:bbox[3], bbox[0]:bbox[2]].copy() if bbox[2]>bbox[0] and bbox[3]>bbox[1] else None
                                                
                                                if crop is not None:
                                                    event_id = f"{int(time.time()*1000)}_{np.random.randint(1000)}"
                                                    img_path = os.path.join(LIVE_IMG_DIR, f"{event_id}.jpg")
                                                    cv2.imwrite(img_path, crop)
                                                    lat, lng = get_latest_gps()
                                                    class_name = model.names[cls_id]
                                                    
                                                    event = {
                                                        "event_id": event_id,
                                                        "timestamp": datetime.now().isoformat(),
                                                        "class_id": cls_id,
                                                        "class_name": class_name,
                                                        "confidence": conf,
                                                        "img_path": f"/live_image/{event_id}",
                                                        "lat": lat,
                                                        "lng": lng
                                                    }
                                                    
                                                    is_abnormal = is_abnormal_event('Normal', class_name)
                                                    if is_abnormal:
                                                        abnormal_events_collection.insert_one(event)
                                                    
                                                    with live_events_lock:
                                                        live_events.append(event)
                                                        if len(live_events) > 30:
                                                            old = live_events.pop(0)
                                                            old_img = os.path.join(LIVE_IMG_DIR, f"{old['event_id']}.jpg")
                                                            if os.path.exists(old_img):
                                                                os.remove(old_img)
                                                    
                                                    print(f"[LIVE] Detected {class_name} with confidence {conf:.2f}")
                        except Exception as e:
                            print(f"[WARNING] YOLO detection error (continuing stream): {e}")
                        
                        # Encode frame to JPEG for streaming
                        try:
                            ret2, jpeg = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
                            if not ret2:
                                print("[WARNING] Failed to encode frame to JPEG")
                                continue
                            
                            frame_data = jpeg.tobytes()
                            yield (b'--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ' + str(len(frame_data)).encode() + b'\r\n\r\n' + frame_data + b'\r\n')
                            frame_count += 1
                            
                        except Exception as e:
                            print(f"[WARNING] Frame encoding error: {e}")
                            continue
                    
                    except Exception as e:
                        print(f"[WARNING] Frame processing error: {e}")
                        stream_error_count += 1
                        time.sleep(0.2)
                        continue
                
                if stream_error_count >= max_stream_errors:
                    print("[WARNING] Too many stream errors, attempting camera restart...")
                    cap.release()
                    cap = None
                    time.sleep(2)
                    retry_count = 0
                    continue
                    
            except Exception as e:
                print(f"[ERROR] Camera error: {e}")
                if cap is not None:
                    cap.release()
                    cap = None
                retry_count += 1
                time.sleep(1)
                continue
            finally:
                if cap is not None:
                    cap.release()
                    cap = None
        
        # If all retries exhausted, switch to DEMO MODE
        print("[INFO] Switching to DEMO MODE for UI testing")
        demo_frame_idx = 0
        
        while live_enabled['value']:
            try:
                # Generate demo frame
                frame, detections = generate_demo_frame(demo_frame_idx)
                
                # Create mock detection events
                for class_name, conf in detections:
                    event_id = f"{int(time.time()*1000)}_{np.random.randint(1000)}"
                    
                    # Save a demo image
                    img_path = os.path.join(LIVE_IMG_DIR, f"{event_id}.jpg")
                    h, w = frame.shape[:2]
                    demo_img = frame[50:300, 100:450].copy()  # Extract a portion
                    cv2.imwrite(img_path, demo_img)
                    
                    lat, lng = get_latest_gps()
                    event = {
                        "event_id": event_id,
                        "timestamp": datetime.now().isoformat(),
                        "class_name": class_name,
                        "confidence": conf,
                        "img_path": f"/live_image/{event_id}",
                        "lat": lat,
                        "lng": lng
                    }
                    
                    is_abnormal = is_abnormal_event('Normal', class_name)
                    if is_abnormal:
                        abnormal_events_collection.insert_one(event)
                    
                    with live_events_lock:
                        live_events.append(event)
                        if len(live_events) > 30:
                            old = live_events.pop(0)
                            old_img = os.path.join(LIVE_IMG_DIR, f"{old['event_id']}.jpg")
                            if os.path.exists(old_img):
                                try:
                                    os.remove(old_img)
                                except:
                                    pass
                
                # Encode frame to JPEG
                ret2, jpeg = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                if ret2:
                    frame_data = jpeg.tobytes()
                    yield (b'--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ' + str(len(frame_data)).encode() + b'\r\n\r\n' + frame_data + b'\r\n')
                
                time.sleep(0.033)  # ~30 FPS
                demo_frame_idx += 1
                
            except Exception as e:
                print(f"[WARNING] Demo mode error: {e}")
                time.sleep(0.5)
                continue
    
    return StreamingResponse(gen(), media_type='multipart/x-mixed-replace; boundary=frame')

@app.get("/live_events")
def get_live_events():
    with live_events_lock:
        # Convert ObjectIds to strings for JSON serialization
        events = []
        for e in reversed(live_events):
            event_copy = dict(e)
            if '_id' in event_copy:
                event_copy['_id'] = str(event_copy['_id'])
            events.append(event_copy)
        return JSONResponse(content={"live_events": events})

@app.get("/live_image/{event_id}")
def get_live_image(event_id: str):
    img_path = os.path.join(LIVE_IMG_DIR, f"{event_id}.jpg")
    if os.path.exists(img_path):
        return FileResponse(img_path, media_type="image/jpeg")
    return HTTPException(status_code=404, detail="Image not found")

@app.post("/clear_events")
def clear_events():
    """Clear only normal events (manual cleanup)"""
    result = normal_events_collection.delete_many({})
    with live_events_lock:
        live_events.clear()
    
    # Clean up orphaned images
    cleanup_old_images()
    
    return {"status": "ok", "deleted_count": result.deleted_count, "message": f"Cleared {result.deleted_count} normal events"}

@app.post("/clear_all_events")
def clear_all_events():
    """Clear both normal and abnormal events (admin function)"""
    normal_result = normal_events_collection.delete_many({})
    abnormal_result = abnormal_events_collection.delete_many({})
    with live_events_lock:
        live_events.clear()
    
    # Clean up orphaned images
    cleanup_old_images()
    
    return {
        "status": "ok", 
        "normal_deleted": normal_result.deleted_count,
        "abnormal_deleted": abnormal_result.deleted_count,
        "message": f"Cleared {normal_result.deleted_count} normal and {abnormal_result.deleted_count} abnormal events"
    }

@app.get("/stats")
def get_stats():
    """Get statistics about events in both collections"""
    normal_count = normal_events_collection.count_documents({})
    abnormal_count = abnormal_events_collection.count_documents({})
    
    # Get recent activity (last 24 hours)
    cutoff_time = datetime.now() - timedelta(hours=24)
    recent_normal = normal_events_collection.count_documents({
        "timestamp": {"$gte": cutoff_time.isoformat()}
    })
    recent_abnormal = abnormal_events_collection.count_documents({
        "timestamp": {"$gte": cutoff_time.isoformat()}
    })
    
    return {
        "normal_events": normal_count,
        "abnormal_events": abnormal_count,
        "recent_normal_events": recent_normal,
        "recent_abnormal_events": recent_abnormal,
        "total_events": normal_count + abnormal_count
    }

# Install schedule package if not available
try:
    import schedule
except ImportError:
    print("[INFO] Installing schedule package...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "schedule"])
    import schedule

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
