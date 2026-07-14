import numpy as np
from collections import defaultdict

def iou(bb1, bb2):
    """Compute IoU between two bounding boxes: [x1, y1, x2, y2]"""
    x_left = max(bb1[0], bb2[0])
    y_top = max(bb1[1], bb2[1])
    x_right = min(bb1[2], bb2[2])
    y_bottom = min(bb1[3], bb2[3])
    if x_right < x_left or y_bottom < y_top:
        return 0.0
    intersection = (x_right - x_left) * (y_bottom - y_top)
    area1 = (bb1[2] - bb1[0]) * (bb1[3] - bb1[1])
    area2 = (bb2[2] - bb2[0]) * (bb2[3] - bb2[1])
    union = area1 + area2 - intersection
    return intersection / union if union > 0 else 0.0

class SimpleTracker:
    def __init__(self, iou_threshold=0.3, max_lost=5):
        self.next_id = 1
        self.tracks = dict()  # track_id: {bbox, last_frame, lost, class_id, history}
        self.iou_threshold = iou_threshold
        self.max_lost = max_lost

    def update(self, detections, frame_idx):
        # detections: list of dicts with keys: bbox, class_id, conf
        updated_tracks = set()
        dets = detections.copy()
        # Match existing tracks
        for tid, track in list(self.tracks.items()):
            best_iou = 0
            best_det = None
            for det in dets:
                iou_score = iou(track['bbox'], det['bbox'])
                if iou_score > best_iou:
                    best_iou = iou_score
                    best_det = det
            if best_iou > self.iou_threshold:
                # Update track
                track['bbox'] = best_det['bbox']
                track['last_frame'] = frame_idx
                track['lost'] = 0
                track['class_id'] = best_det['class_id']
                track['conf'] = best_det['conf']
                track['history'].append((frame_idx, best_det['bbox']))
                updated_tracks.add(tid)
                dets.remove(best_det)
            else:
                track['lost'] += 1
        # Remove lost tracks
        lost_ids = [tid for tid, t in self.tracks.items() if t['lost'] > self.max_lost]
        for tid in lost_ids:
            del self.tracks[tid]
        # Add new tracks
        for det in dets:
            self.tracks[self.next_id] = {
                'bbox': det['bbox'],
                'last_frame': frame_idx,
                'lost': 0,
                'class_id': det['class_id'],
                'conf': det['conf'],
                'history': [(frame_idx, det['bbox'])]
            }
            self.next_id += 1
        return self.tracks

    def get_tracks(self):
        return self.tracks

    def get_behavior_flags(self, min_stationary_frames=5, min_move_dist=10):
        # Analyze each track for stationary or limping
        flags = {}
        for tid, t in self.tracks.items():
            hist = t['history']
            if len(hist) < min_stationary_frames:
                flags[tid] = 'Normal'
                continue
            # Check for stationary
            positions = [((b[0]+b[2])/2, (b[1]+b[3])/2) for _, b in hist[-min_stationary_frames:]]
            dists = [np.linalg.norm(np.array(positions[i]) - np.array(positions[i-1])) for i in range(1, len(positions))]
            total_move = sum(dists)
            if total_move < min_move_dist:
                flags[tid] = 'No movement'
            elif any(d < 2 for d in dists):
                flags[tid] = 'Possible limping'
            else:
                flags[tid] = 'Normal'
        return flags
