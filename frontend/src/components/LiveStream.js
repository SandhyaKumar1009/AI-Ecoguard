import React from "react";

export default function LiveStream() {
  return (
    <div style={{textAlign:'center', margin:'32px 0'}}>
      <h2 style={{color:'#007bff'}}>Live Camera Feed (AI Detection)</h2>
      <img
        src="http://127.0.0.1:8000/live_stream"
        alt="Live Stream"
        style={{
          width: '640px',
          maxWidth: '100%',
          borderRadius: 10,
          boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
          border: '4px solid #e3f2fd',
        }}
      />
      <div style={{marginTop:8, color:'#888'}}>This is your real-time AI-analyzed video stream from your webcam or camera.</div>
    </div>
  );
}
