import React from "react";

export default function VideoPreview({ videoUrl }) {
  if (!videoUrl) return null;
  return (
    <div style={{ margin: '18px 0', textAlign: 'center' }}>
      <video src={videoUrl} controls style={{maxWidth:'100%', borderRadius: 8, boxShadow:'0 2px 8px rgba(0,0,0,0.12)'}} />
    </div>
  );
}
