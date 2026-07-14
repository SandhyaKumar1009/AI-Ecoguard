import React, { useEffect, useState } from "react";
import axios from "axios";
import { FaEye, FaClock, FaSignal, FaExclamationTriangle, FaPaw, FaHeartbeat } from "react-icons/fa";

const classIcons = {
  'elephant': '🐘',
  'tiger': '🐯',
  'lion': '🦁',
  'deer': '🦌',
  'leopard': '🐆',
  'dog': '🐕',
  'person': '👤',
  'gun': '🔫',
  'knife': '🔪'
};

const behaviorIcons = {
  'No movement': FaExclamationTriangle,
  'Possible limping': FaHeartbeat,
  'Normal': FaPaw
};

export default function LiveAnalytics() {
  const [events, setEvents] = useState([]);
  const [isConnected, setIsConnected] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const fetchLive = async () => {
      try {
        const res = await axios.get("http://127.0.0.1:8000/live_events");
        setEvents(res.data.live_events || []);
        setLastUpdate(new Date());
        setIsConnected(true);
        setPulse(true);
        setTimeout(() => setPulse(false), 500);
      } catch {
        setEvents([]);
        setIsConnected(false);
      }
    };
    
    fetchLive();
    const interval = setInterval(fetchLive, 1500);
    return () => clearInterval(interval);
  }, []);

  // Enhanced Stats
  const total = events.length;
  const byClass = {};
  const byBehavior = {};
  const recentEvents = events.slice(0, 8);
  
  events.forEach(e => {
    if (!byClass[e.class_name]) byClass[e.class_name] = 0;
    byClass[e.class_name]++;
    
    const behavior = e.behavior || 'Normal';
    if (!byBehavior[behavior]) byBehavior[behavior] = 0;
    byBehavior[behavior]++;
  });

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="live-analytics">
      {/* Header with connection status */}
      <div className="analytics-header">
        <div className="header-content">
          <h3 className="analytics-title">
            <FaEye className="title-icon" />
            Live Stream Analytics
          </h3>
          <div className="connection-status">
            <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
              <FaSignal className="signal-icon" />
              <span className="status-text">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <div className="last-update">
              <FaClock className="clock-icon" />
              <span>{formatTime(lastUpdate)}</span>
            </div>
          </div>
        </div>
        
        {/* Real-time pulse indicator */}
        <div className={`pulse-indicator ${pulse ? 'active' : ''}`}>
          <div className="pulse-ring"></div>
          <div className="pulse-ring"></div>
          <div className="pulse-ring"></div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card total-detections">
          <div className="stat-icon">
            <FaEye />
          </div>
          <div className="stat-content">
            <div className="stat-value">{total}</div>
            <div className="stat-label">Total Detections</div>
          </div>
        </div>

        <div className="stat-card unique-classes">
          <div className="stat-icon">
            <FaPaw />
          </div>
          <div className="stat-content">
            <div className="stat-value">{Object.keys(byClass).length}</div>
            <div className="stat-label">Unique Classes</div>
          </div>
        </div>

        <div className="stat-card alerts">
          <div className="stat-icon">
            <FaExclamationTriangle />
          </div>
          <div className="stat-content">
            <div className="stat-value">
              {byBehavior['No movement'] || 0}
            </div>
            <div className="stat-label">Alerts</div>
          </div>
        </div>
      </div>

      {/* Class Distribution */}
      <div className="class-distribution">
        <h4 className="section-title">Class Distribution</h4>
        <div className="class-bars">
          {Object.entries(byClass).map(([className, count]) => (
            <div key={className} className="class-bar-item">
              <div className="class-info">
                <span className="class-icon">{classIcons[className] || '❓'}</span>
                <span className="class-name">{className}</span>
                <span className="class-count">{count}</span>
              </div>
              <div className="class-bar">
                <div 
                  className="class-bar-fill"
                  style={{ 
                    width: `${(count / total) * 100}%`,
                    background: `linear-gradient(90deg, #F6E96B 0%, #BEDC74 100%)`
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Detections */}
      <div className="recent-detections">
        <h4 className="section-title">Recent Detections</h4>
        <div className="detections-grid">
          {recentEvents.map((event, index) => {
            const BehaviorIcon = behaviorIcons[event.behavior] || FaPaw;
            return (
              <div 
                key={event.event_id || index} 
                className="detection-card"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="detection-image">
                  {event.img_path ? (
                    <img 
                      src={`http://127.0.0.1:8000${event.img_path}`} 
                      alt={event.class_name}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div className="image-placeholder">
                    <FaEye />
                  </div>
                  <div className="detection-overlay">
                    <div className="detection-time">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </div>
                    <div className="detection-confidence">
                      {event.confidence ? `${(event.confidence * 100).toFixed(0)}%` : 'N/A'}
                    </div>
                  </div>
                </div>
                <div className="detection-info">
                  <div className="detection-class">
                    <span className="class-emoji">{classIcons[event.class_name] || '❓'}</span>
                    {event.class_name}
                  </div>
                  <div className="detection-behavior">
                    <BehaviorIcon className="behavior-icon" />
                    {event.behavior || 'Normal'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {recentEvents.length === 0 && (
          <div className="no-detections">
            <FaEye className="no-detections-icon" />
            <p>No recent detections</p>
            <small>Live stream is active and monitoring...</small>
          </div>
        )}
      </div>

      <style jsx>{`
        .live-analytics {
          background: white;
          border-radius: 20px;
          padding: 24px;
          box-shadow: 0 8px 32px rgba(56, 127, 57, 0.12);
          border: 1px solid rgba(190, 220, 116, 0.2);
          margin-top: 24px;
        }

        .analytics-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid rgba(190, 220, 116, 0.2);
        }

        .header-content {
          display: flex;
          align-items: center;
          gap: 24px;
        }

        .analytics-title {
          font-family: 'Inter', sans-serif;
          font-weight: 700;
          color: #387F39;
          margin: 0;
          font-size: 1.5rem;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .title-icon {
          color: #BEDC74;
          font-size: 1.2em;
        }

        .connection-status {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 20px;
          font-size: 0.85rem;
          font-weight: 600;
        }

        .status-indicator.connected {
          background: rgba(39, 174, 96, 0.1);
          color: #27ae60;
        }

        .status-indicator.disconnected {
          background: rgba(231, 76, 60, 0.1);
          color: #e74c3c;
        }

        .signal-icon {
          animation: pulse 2s infinite;
        }

        .last-update {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #666;
          font-size: 0.85rem;
        }

        .pulse-indicator {
          position: relative;
          width: 40px;
          height: 40px;
        }

        .pulse-ring {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 20px;
          height: 20px;
          border: 2px solid #BEDC74;
          border-radius: 50%;
          opacity: 0;
        }

        .pulse-indicator.active .pulse-ring:nth-child(1) {
          animation: pulse-ring 1s ease-out;
        }

        .pulse-indicator.active .pulse-ring:nth-child(2) {
          animation: pulse-ring 1s ease-out 0.2s;
        }

        .pulse-indicator.active .pulse-ring:nth-child(3) {
          animation: pulse-ring 1s ease-out 0.4s;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
          background: linear-gradient(135deg, rgba(246, 233, 107, 0.1) 0%, rgba(190, 220, 116, 0.1) 100%);
          border-radius: 16px;
          border: 1px solid rgba(190, 220, 116, 0.3);
          transition: all 0.3s ease;
        }

        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(56, 127, 57, 0.15);
        }

        .stat-icon {
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, #F6E96B 0%, #BEDC74 100%);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #387F39;
          font-size: 1.2rem;
        }

        .stat-value {
          font-family: 'Inter', sans-serif;
          font-weight: 800;
          font-size: 2rem;
          color: #387F39;
          line-height: 1;
        }

        .stat-label {
          font-size: 0.85rem;
          color: #666;
          font-weight: 500;
        }

        .section-title {
          font-family: 'Inter', sans-serif;
          font-weight: 600;
          color: #387F39;
          margin: 0 0 16px 0;
          font-size: 1.1rem;
        }

        .class-distribution {
          margin-bottom: 24px;
        }

        .class-bars {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .class-bar-item {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .class-info {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 120px;
          font-size: 0.9rem;
        }

        .class-icon {
          font-size: 1.2rem;
        }

        .class-name {
          font-weight: 600;
          color: #387F39;
          text-transform: capitalize;
        }

        .class-count {
          color: #666;
          font-size: 0.8rem;
        }

        .class-bar {
          flex: 1;
          height: 8px;
          background: rgba(190, 220, 116, 0.2);
          border-radius: 4px;
          overflow: hidden;
        }

        .class-bar-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 0.8s ease;
        }

        .recent-detections {
          margin-top: 24px;
        }

        .detections-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 16px;
        }

        .detection-card {
          background: white;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid rgba(190, 220, 116, 0.2);
          transition: all 0.3s ease;
          animation: slideInUp 0.5s ease-out both;
        }

        .detection-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(56, 127, 57, 0.15);
        }

        .detection-image {
          position: relative;
          width: 100%;
          height: 100px;
          overflow: hidden;
        }

        .detection-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }

        .detection-card:hover .detection-image img {
          transform: scale(1.1);
        }

        .image-placeholder {
          display: none;
          width: 100%;
          height: 100%;
          background: rgba(190, 220, 116, 0.1);
          align-items: center;
          justify-content: center;
          color: #BEDC74;
          font-size: 1.5rem;
        }

        .detection-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(135deg, rgba(56, 127, 57, 0.8) 0%, transparent 100%);
          color: white;
          padding: 8px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .detection-card:hover .detection-overlay {
          opacity: 1;
        }

        .detection-time {
          font-size: 0.7rem;
          font-weight: 600;
        }

        .detection-confidence {
          font-size: 0.7rem;
          font-weight: 600;
          text-align: right;
        }

        .detection-info {
          padding: 12px;
        }

        .detection-class {
          display: flex;
          align-items: center;
          gap: 6px;
          font-weight: 600;
          color: #387F39;
          font-size: 0.85rem;
          margin-bottom: 4px;
        }

        .class-emoji {
          font-size: 1rem;
        }

        .detection-behavior {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.75rem;
          color: #666;
        }

        .behavior-icon {
          font-size: 0.7rem;
        }

        .no-detections {
          text-align: center;
          padding: 40px 20px;
          color: #666;
        }

        .no-detections-icon {
          font-size: 3rem;
          color: #BEDC74;
          margin-bottom: 16px;
        }

        @keyframes pulse-ring {
          0% {
            width: 20px;
            height: 20px;
            opacity: 1;
          }
          100% {
            width: 60px;
            height: 60px;
            opacity: 0;
          }
        }

        @keyframes slideInUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        @media (max-width: 768px) {
          .analytics-header {
            flex-direction: column;
            gap: 16px;
            align-items: flex-start;
          }

          .header-content {
            flex-direction: column;
            gap: 12px;
            align-items: flex-start;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }

          .detections-grid {
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
            gap: 12px;
          }
        }
      `}</style>
    </div>
  );
}
