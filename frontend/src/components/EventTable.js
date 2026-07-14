import React, { useState, useEffect } from "react";
import { FaEye, FaClock, FaIdCard, FaTag, FaChartLine, FaExclamationTriangle, FaPaw } from "react-icons/fa";

const behaviorConfig = {
  'No movement': {
    color: '#ff6b6b',
    bgColor: 'rgba(255, 107, 107, 0.1)',
    icon: FaExclamationTriangle,
    label: 'Alert'
  },
  'Possible limping': {
    color: '#f39c12',
    bgColor: 'rgba(243, 156, 18, 0.1)',
    icon: FaPaw,
    label: 'Warning'
  },
  'Normal': {
    color: '#27ae60',
    bgColor: 'rgba(39, 174, 96, 0.1)',
    icon: FaEye,
    label: 'Normal'
  }
};

const classConfig = {
  'elephant': { color: '#8e44ad', icon: '🐘' },
  'tiger': { color: '#e67e22', icon: '🐯' },
  'lion': { color: '#f39c12', icon: '🦁' },
  'deer': { color: '#27ae60', icon: '🦌' },
  'leopard': { color: '#34495e', icon: '🐆' },
  'dog': { color: '#95a5a6', icon: '🐕' },
  'person': { color: '#e74c3c', icon: '👤' },
  'gun': { color: '#c0392b', icon: '🔫' },
  'knife': { color: '#8e44ad', icon: '🔪' }
};

export default function EventTable({ events }) {
  const [visibleEvents, setVisibleEvents] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: 'timestamp', direction: 'desc' });
  const [filterBehavior, setFilterBehavior] = useState('all');

  useEffect(() => {
    // Simplified event loading
    const timer = setTimeout(() => {
      setVisibleEvents(events);
    }, 50);
    return () => clearTimeout(timer);
  }, [events]);

  const sortedEvents = [...visibleEvents].sort((a, b) => {
    if (sortConfig.key === 'timestamp') {
      return sortConfig.direction === 'asc' 
        ? new Date(a.timestamp) - new Date(b.timestamp)
        : new Date(b.timestamp) - new Date(a.timestamp);
    }
    if (sortConfig.key === 'confidence') {
      return sortConfig.direction === 'asc' 
        ? (a.confidence || 0) - (b.confidence || 0)
        : (b.confidence || 0) - (a.confidence || 0);
    }
    return 0;
  });

  const filteredEvents = filterBehavior === 'all' 
    ? sortedEvents 
    : sortedEvents.filter(e => e.behavior === filterBehavior);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const getBehaviorConfig = (behavior) => {
    return behaviorConfig[behavior] || behaviorConfig['Normal'];
  };

  const getClassConfig = (className) => {
    return classConfig[className?.toLowerCase()] || { color: '#95a5a6', icon: '❓' };
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="event-table-container">
      {/* Header with filters */}
      <div className="table-header">
        <h3 style={{
          fontFamily: 'Inter, sans-serif',
          fontWeight: 700,
          color: '#2c3e50',
          margin: '0 0 16px 0',
          fontSize: '1.5rem'
        }}>
          <FaEye style={{ marginRight: 8, color: '#BEDC74' }} />
          Detection Events
        </h3>
        
        {/* Filter buttons */}
        <div className="filter-buttons">
          {Object.entries(behaviorConfig).map(([behavior, config]) => (
            <button
              key={behavior}
              onClick={() => setFilterBehavior(filterBehavior === behavior ? 'all' : behavior)}
              style={{
                background: filterBehavior === behavior ? config.color : 'transparent',
                color: filterBehavior === behavior ? 'white' : config.color,
                border: `2px solid ${config.color}`,
                borderRadius: 20,
                padding: '8px 16px',
                margin: '0 8px 8px 0',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                fontSize: '0.85rem'
              }}
            >
              <config.icon style={{ marginRight: 6 }} />
              {config.label}
            </button>
          ))}
        </div>
      </div>

      {/* Enhanced Table */}
      <div className="table-wrapper">
        <table className="event-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('timestamp')} className="sortable-header">
                <FaClock style={{ marginRight: 6 }} />
                Timestamp
                {sortConfig.key === 'timestamp' && (
                  <span style={{ marginLeft: 4 }}>
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th>Image</th>
              <th>Frame</th>
              <th>Track ID</th>
              <th>Class</th>
              <th onClick={() => handleSort('confidence')} className="sortable-header">
                <FaChartLine style={{ marginRight: 6 }} />
                Confidence
                {sortConfig.key === 'confidence' && (
                  <span style={{ marginLeft: 4 }}>
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th>Behavior</th>
            </tr>
          </thead>
          <tbody>
            {filteredEvents.map((event, index) => {
              const behavior = getBehaviorConfig(event.behavior);
              const classInfo = getClassConfig(event.class_name);
              
              return (
                <tr 
                  key={event._id || index}
                  className="event-row"
                  style={{
                    animation: `slideInUp 0.3s ease-out ${index * 0.05}s both`
                  }}
                >
                  <td className="timestamp-cell">
                    <div className="timestamp-content">
                      <FaClock style={{ color: '#BEDC74', marginRight: 8 }} />
                      {formatTimestamp(event.timestamp)}
                    </div>
                  </td>
                  <td className="image-cell">
                    {event.img_path ? (
                      <div className="image-container">
                        <img 
                          src={`http://127.0.0.1:8000${event.img_path}`} 
                          alt="Detection" 
                          className="event-image"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                        <div className="image-placeholder">
                          <FaEye style={{ fontSize: 24, color: '#BEDC74' }} />
                        </div>
                      </div>
                    ) : (
                      <div className="no-image">-</div>
                    )}
                  </td>
                  <td className="frame-cell">{event.frame || '-'}</td>
                  <td className="track-cell">
                    <div className="track-id">
                      <FaIdCard style={{ color: '#A2CA71', marginRight: 6 }} />
                      {event.track_id || '-'}
                    </div>
                  </td>
                  <td className="class-cell">
                    <div className="class-badge" style={{ backgroundColor: `${classInfo.color}20`, color: classInfo.color }}>
                      <span style={{ fontSize: 16, marginRight: 6 }}>{classInfo.icon}</span>
                      {event.class_name || '-'}
                    </div>
                  </td>
                  <td className="confidence-cell">
                    {event.confidence ? (
                      <div className="confidence-bar">
                        <div 
                          className="confidence-fill"
                          style={{ 
                            width: `${event.confidence * 100}%`,
                            background: `linear-gradient(90deg, #F6E96B 0%, #BEDC74 100%)`
                          }}
                        />
                        <span className="confidence-text">
                          {(event.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                    ) : '-'}
                  </td>
                  <td className="behavior-cell">
                    <div 
                      className="behavior-badge"
                      style={{
                        backgroundColor: behavior.bgColor,
                        color: behavior.color,
                        border: `1px solid ${behavior.color}40`
                      }}
                    >
                      <behavior.icon style={{ marginRight: 6 }} />
                      {event.behavior || 'Normal'}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        
        {filteredEvents.length === 0 && (
          <div className="no-events">
            <FaEye style={{ fontSize: 48, color: '#BEDC74', marginBottom: 16 }} />
            <h4 style={{ color: '#2c3e50', margin: '0 0 8px 0' }}>No events detected</h4>
            <p style={{ color: '#666', margin: 0 }}>Upload a video or enable live detection to see events here</p>
          </div>
        )}
      </div>

      <style jsx>{`
        .event-table-container {
          background: white;
          border-radius: 16px;
          box-shadow: 0 4px 20px rgba(56, 127, 57, 0.12);
          overflow: hidden;
          border: 1px solid rgba(190, 220, 116, 0.2);
        }

        .table-header {
          padding: 20px;
          background: linear-gradient(135deg, rgba(246, 233, 107, 0.1) 0%, rgba(190, 220, 116, 0.1) 100%);
          border-bottom: 1px solid rgba(190, 220, 116, 0.2);
        }

        .filter-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .table-wrapper {
          overflow-x: auto;
          max-height: 500px;
          overflow-y: auto;
        }

        .event-table {
          width: 100%;
          border-collapse: collapse;
          font-family: 'Noto Sans', sans-serif;
        }

        .event-table th {
          background: linear-gradient(135deg, #387F39 0%, #A2CA71 100%);
          color: white;
          padding: 12px 8px;
          text-align: left;
          font-weight: 600;
          font-size: 0.85rem;
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .sortable-header {
          cursor: pointer;
          transition: background 0.3s ease;
        }

        .sortable-header:hover {
          background: linear-gradient(135deg, #A2CA71 0%, #BEDC74 100%) !important;
        }

        .event-row {
          border-bottom: 1px solid rgba(190, 220, 116, 0.1);
          transition: all 0.3s ease;
        }

        .event-row:hover {
          background: rgba(246, 233, 107, 0.05);
          transform: translateX(2px);
        }

        .event-row td {
          padding: 12px 8px;
          vertical-align: middle;
        }

        .timestamp-content {
          display: flex;
          align-items: center;
          font-weight: 500;
          color: #2c3e50;
        }

        .image-container {
          position: relative;
          width: 60px;
          height: 45px;
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid rgba(190, 220, 116, 0.3);
        }

        .event-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }

        .event-image:hover {
          transform: scale(1.05);
        }

        .image-placeholder {
          display: none;
          width: 100%;
          height: 100%;
          background: rgba(190, 220, 116, 0.1);
          align-items: center;
          justify-content: center;
        }

        .no-image {
          color: #999;
          font-style: italic;
        }

        .track-id {
          display: flex;
          align-items: center;
          font-weight: 500;
          color: #2c3e50;
        }

        .class-badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 8px;
          border-radius: 12px;
          font-weight: 600;
          font-size: 0.8rem;
        }

        .confidence-bar {
          position: relative;
          width: 80px;
          height: 6px;
          background: rgba(190, 220, 116, 0.2);
          border-radius: 3px;
          overflow: hidden;
        }

        .confidence-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s ease;
        }

        .confidence-text {
          position: absolute;
          top: -16px;
          right: 0;
          font-size: 0.7rem;
          font-weight: 600;
          color: #2c3e50;
        }

        .behavior-badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 8px;
          border-radius: 12px;
          font-weight: 600;
          font-size: 0.8rem;
        }

        .no-events {
          text-align: center;
          padding: 40px 20px;
          color: #666;
        }

        @keyframes slideInUp {
          from {
            transform: translateY(10px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        @media (max-width: 768px) {
          .event-table th,
          .event-table td {
            padding: 8px 6px;
            font-size: 0.75rem;
          }

          .image-container {
            width: 50px;
            height: 35px;
          }

          .confidence-bar {
            width: 60px;
          }
        }
      `}</style>
    </div>
  );
}
