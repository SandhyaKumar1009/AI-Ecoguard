import React, { useState, useEffect } from "react";

export default function StatsCard({ title, value, icon }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 800;
    const steps = 40;
    const increment = value / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <div className="botanical-stat-card">
      <div className="botanical-stat-icon">{icon}</div>
      <h3 className="botanical-stat-title">{title}</h3>
      <div className="botanical-stat-value">{displayValue.toLocaleString()}</div>
    </div>
  );
}
