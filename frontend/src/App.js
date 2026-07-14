import React, { useState, useEffect } from "react";
import axios from "axios";
import { Leaf, Upload, Trash2, Play, Pause, AlertTriangle, CheckCircle, Loader, Database, BarChart3, PieChart } from "lucide-react";
import StatsCard from "./components/StatsCard";
import EventTable from "./components/EventTable";
import VideoPreview from "./components/VideoPreview";
import SpeciesPieChart from "./components/SpeciesPieChart";
import BehaviorBarChart from "./components/BehaviorBarChart";
import LiveStream from "./components/LiveStream";
import LiveAnalytics from "./components/LiveAnalytics";
import useGeolocation from "./hooks/useGeolocation";
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [liveEnabled, setLiveEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [stats, setStats] = useState({});
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const coords = useGeolocation();

  useEffect(() => {
    const timer = setTimeout(() => setShowWelcome(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    axios.post("http://127.0.0.1:8000/set_live_enabled?enabled=" + liveEnabled).catch(() => {});
  }, [liveEnabled]);

  useEffect(() => {
    if (coords.lat && coords.lng && liveEnabled) {
      axios.post("http://127.0.0.1:8000/set_gps?lat=" + coords.lat + "&lng=" + coords.lng).catch(() => {});
    }
  }, [coords.lat, coords.lng, liveEnabled]);

  const fetchAllEvents = async () => {
    try {
      setConnectionError(false);
      const [uploaded, live, statsData] = await Promise.all([
        axios.get("http://127.0.0.1:8000/events"),
        axios.get("http://127.0.0.1:8000/live_events"),
        axios.get("http://127.0.0.1:8000/stats")
      ]);
      
      const all = [...(uploaded.data.events || []), ...((live.data.live_events || []))];
      const seen = new Set();
      const merged = all.filter(e => {
        const id = e.event_id || e._id;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
      setEvents(merged);
      setStats(statsData.data);
    } catch (error) {
      console.error("Error fetching events:", error);
      setConnectionError(true);
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEvents();
    const interval = setInterval(fetchAllEvents, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
    setVideoUrl(selectedFile ? URL.createObjectURL(selectedFile) : "");
    setMessage("");
  };

  const handleUpload = async () => {
    if (!file) {
      showMessage("Please select a video file first", "error");
      return;
    }
    
    setUploading(true);
    setUploadProgress(0);
    setMessage("");
    const formData = new FormData();
    formData.append("file", file);
    
    try {
      setUploadProgress(10);
      showMessage("Analyzing your video...", "success");
      
      const res = await axios.post("http://127.0.0.1:8000/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 300000,
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(progress);
        }
      });
      
      setUploadProgress(100);
      const eventsDetected = res.data.events_detected || 0;
      showMessage(
        `Analysis complete. ${eventsDetected} events detected`,
        eventsDetected > 0 ? "success" : "warning"
      );
      await fetchAllEvents();
    } catch (err) {
      console.error("Upload error:", err);
      setUploadProgress(0);
      let errorMessage = "Upload failed. Please try again.";
      if (err.code === 'ECONNABORTED') {
        errorMessage = "Upload timed out. Try a shorter video.";
      } else if (err.response?.data?.detail) {
        errorMessage = err.response.data.detail;
      }
      showMessage(errorMessage, "error");
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 2000);
    }
  };

  const handleClearEvents = async () => {
    if (!showClearConfirm) {
      setShowClearConfirm(true);
      setTimeout(() => setShowClearConfirm(false), 3000);
      return;
    }

    try {
      const res = await axios.post("http://127.0.0.1:8000/clear_events");
      setEvents([]);
      showMessage(`Cleared ${res.data.deleted_count} events`, "success");
      setShowClearConfirm(false);
      await fetchAllEvents();
    } catch (error) {
      console.error("Clear events error:", error);
      showMessage("Failed to clear events. Please try again.", "error");
      setShowClearConfirm(false);
    }
  };

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
    if (type === "success") {
      setTimeout(() => setMessage(""), 5000);
    }
  };

  const animalClasses = ["elephant", "tiger", "lion", "deer", "leopard", "dog", "bird", "cat", "horse", "cow", "zebra", "giraffe"];
  const threatClasses = ["person", "gun", "knife"];
  
  const totalEvents = events.length;
  
  const detectedAnimals = new Set();
  events.forEach(e => {
    const className = e.class_name?.toLowerCase();
    if (className && animalClasses.includes(className)) {
      detectedAnimals.add(className);
    }
  });
  const animalEvents = detectedAnimals.size;
  
  const poacherEvents = events.filter((e) => {
    const className = e.class_name?.toLowerCase();
    return threatClasses.includes(className);
  }).length;
  
  const alertEvents = events.filter((e) => {
    const className = e.class_name?.toLowerCase();
    const isHighThreat = threatClasses.includes(className);
    const isAbnormal = e.behavior === "Possible limping" || e.behavior === "No movement";
    return isHighThreat || isAbnormal;
  }).length;

  const fileInputRef = React.useRef();
  const handleFileButtonClick = () => fileInputRef.current?.click();

  if (showWelcome) {
    return (
      <div className="botanical-welcome">
        <div className="botanical-welcome-content">
          <div className="botanical-welcome-icon">
            <Leaf size={120} strokeWidth={1.5} />
          </div>
          <h1 className="botanical-welcome-title">AI EcoGuard</h1>
          <p className="botanical-welcome-subtitle">Wildlife Monitoring & Conservation</p>
          <div className="botanical-loading-spinner">
            <Loader size={48} strokeWidth={1.5} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="botanical-app">
      {/* Paper Grain Texture Overlay */}
      <div
        className="botanical-paper-grain"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />

      {/* Header */}
      <header className="botanical-header">
        <div className="botanical-header-content">
          <div className="botanical-header-left">
            <div className="botanical-logo">
              <Leaf size={32} strokeWidth={1.5} />
            </div>
            <div className="botanical-header-text">
              <h1 className="botanical-header-title">AI <em>EcoGuard</em></h1>
              <p className="botanical-header-subtitle">Wildlife Monitoring</p>
            </div>
          </div>
          
          <button
            onClick={() => setLiveEnabled(v => !v)}
            className={`botanical-btn botanical-btn-live ${liveEnabled ? 'botanical-btn-live-on' : 'botanical-btn-live-off'}`}
            disabled={connectionError}
          >
            {liveEnabled ? (
              <>
                <Play size={16} strokeWidth={1.5} />
                <span>Live Detection</span>
              </>
            ) : (
              <>
                <Pause size={16} strokeWidth={1.5} />
                <span>Offline</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="botanical-main">
        {/* Top Stats Row */}
        <section className="botanical-stats-section">
          <div className="botanical-stats-grid">
            <StatsCard title="Total Events" value={totalEvents} icon="📊" />
            <StatsCard title="Species Detected" value={animalEvents} icon="🦁" />
            <StatsCard title="Threats Identified" value={poacherEvents} icon="⚠️" />
            <StatsCard title="Critical Alerts" value={alertEvents} icon="🚨" />
          </div>
        </section>

        {/* Connection Error */}
        {connectionError && (
          <div className="botanical-connection-error">
            <AlertTriangle size={20} strokeWidth={1.5} />
            <span>Backend connection failed. Check if the server is running.</span>
          </div>
        )}

        {/* Message Display */}
        {message && (
          <div className={`botanical-message botanical-message-${messageType}`}>
            {messageType === "success" ? (
              <CheckCircle size={20} strokeWidth={1.5} />
            ) : (
              <AlertTriangle size={20} strokeWidth={1.5} />
            )}
            <span>{message}</span>
          </div>
        )}

        {/* Main Grid */}
        <div className="botanical-grid">
          {/* Left Column: Upload & Controls */}
          <aside className="botanical-sidebar">
            <div className="botanical-card">
              <h2 className="botanical-card-title">Analysis</h2>
              <div className="botanical-upload-section">
                <input
                  type="file"
                  accept="video/*"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <button 
                  onClick={handleFileButtonClick}
                  className="botanical-btn botanical-btn-secondary"
                  disabled={uploading}
                >
                  <Upload size={18} strokeWidth={1.5} />
                  Choose Video
                </button>
                
                <button 
                  onClick={handleUpload}
                  className="botanical-btn botanical-btn-primary"
                  disabled={uploading || !file}
                >
                  {uploading ? (
                    <>
                      <Loader size={18} strokeWidth={1.5} className="botanical-spinner" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <BarChart3 size={18} strokeWidth={1.5} />
                      Analyze Video
                    </>
                  )}
                </button>

                {uploading && uploadProgress > 0 && (
                  <div className="botanical-progress">
                    <div className="botanical-progress-bar">
                      <div 
                        className="botanical-progress-fill"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <span className="botanical-progress-text">{uploadProgress}%</span>
                  </div>
                )}

                <button 
                  onClick={handleClearEvents}
                  className={`botanical-btn botanical-btn-danger ${showClearConfirm ? 'botanical-btn-danger-confirm' : ''}`}
                  disabled={events.length === 0}
                >
                  <Trash2 size={18} strokeWidth={1.5} />
                  {showClearConfirm ? 'Confirm Clear' : 'Clear Events'}
                </button>
              </div>
            </div>

            {/* DB Stats */}
            {stats.total_events !== undefined && (
              <div className="botanical-card">
                <h3 className="botanical-card-subtitle">Database</h3>
                <div className="botanical-db-stats">
                  <div className="botanical-db-item">
                    <span className="botanical-db-label">Normal</span>
                    <span className="botanical-db-value">{stats.normal_events || 0}</span>
                  </div>
                  <div className="botanical-db-item">
                    <span className="botanical-db-label">Abnormal</span>
                    <span className="botanical-db-value">{stats.abnormal_events || 0}</span>
                  </div>
                  <div className="botanical-db-item">
                    <span className="botanical-db-label">Recent (24h)</span>
                    <span className="botanical-db-value">{stats.recent_abnormal_events || 0}</span>
                  </div>
                </div>
              </div>
            )}
          </aside>

          {/* Center: Live Stream */}
          <section className="botanical-live-section">
            {liveEnabled ? (
              <div className="botanical-card botanical-card-live">
                <LiveStream setCameraError={setCameraError} />
                {cameraError && (
                  <div className="botanical-error">
                    <AlertTriangle size={20} strokeWidth={1.5} />
                    {cameraError}
                  </div>
                )}
                <LiveAnalytics />
              </div>
            ) : (
              <div className="botanical-card botanical-card-placeholder">
                <Pause size={64} strokeWidth={1} />
                <p>Live detection is offline</p>
              </div>
            )}
          </section>

          {/* Right: Charts */}
          <aside className="botanical-charts">
            <div className="botanical-card">
              <SpeciesPieChart events={events} />
            </div>
            <div className="botanical-card">
              <BehaviorBarChart events={events} />
            </div>
          </aside>
        </div>

        {/* Video Preview & Events */}
        <section className="botanical-full-width">
          <VideoPreview videoUrl={videoUrl} />
          <div className="botanical-card">
            <h2 className="botanical-card-title">
              <PieChart size={20} strokeWidth={1.5} />
              Detection Analysis
            </h2>
            <EventTable events={events} />
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
