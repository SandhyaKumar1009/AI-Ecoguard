import React from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Animal icon URLs (distinct for each animal)
const animalIcons = {
  tiger: new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/616/616408.png", // Tiger icon
    iconSize: [40, 40],
    iconAnchor: [20, 39],
    popupAnchor: [0, -30],
  }),
  lion: new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/1734/1734157.png", // Lion icon
    iconSize: [40, 40],
    iconAnchor: [20, 39],
    popupAnchor: [0, -30],
  }),
  elephant: new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/1734/1734158.png", // Elephant icon
    iconSize: [40, 40],
    iconAnchor: [20, 39],
    popupAnchor: [0, -30],
  }),
  dog: new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/616/616408.png", // Dog icon
    iconSize: [40, 40],
    iconAnchor: [20, 39],
    popupAnchor: [0, -30],
  }),
  deer: new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/1734/1734160.png", // Deer icon
    iconSize: [40, 40],
    iconAnchor: [20, 39],
    popupAnchor: [0, -30],
  }),
  leopard: new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/1734/1734159.png", // Leopard icon
    iconSize: [40, 40],
    iconAnchor: [20, 39],
    popupAnchor: [0, -30],
  }),
};

// Center of India
const INDIA_CENTER = [22.5937, 78.9629];
const INDIA_BOUNDS = [
  [6.5, 68.1],   // Southwest (Kanyakumari)
  [37.1, 97.4],  // Northeast (Arunachal Pradesh)
];

// Static animal locations: one or more for each state (examples)
const staticAnimals = [
  { name: "Tiger", type: "tiger", lat: 23.1793, lng: 80.0260, desc: "Madhya Pradesh (Kanha National Park)" },
  { name: "Lion", type: "lion", lat: 21.1245, lng: 70.8216, desc: "Gujarat (Gir National Park)" },
  { name: "Elephant", type: "elephant", lat: 10.9657, lng: 76.7358, desc: "Kerala (Silent Valley)" },
  { name: "Deer", type: "deer", lat: 28.7041, lng: 77.1025, desc: "Delhi (Ridge Forest)" },
  { name: "Leopard", type: "leopard", lat: 19.7515, lng: 75.7139, desc: "Maharashtra (Sanjay Gandhi NP)" },
  { name: "Dog", type: "dog", lat: 12.9716, lng: 77.5946, desc: "Karnataka (Bengaluru Urban)" },
  { name: "Tiger", type: "tiger", lat: 26.8467, lng: 80.9462, desc: "Uttar Pradesh (Dudhwa Tiger Reserve)" },
  { name: "Elephant", type: "elephant", lat: 26.9124, lng: 75.7873, desc: "Rajasthan (Ranthambore)" },
  { name: "Dog", type: "dog", lat: 22.2587, lng: 71.1924, desc: "Gujarat (Ahmedabad)" },
  { name: "Lion", type: "lion", lat: 24.5854, lng: 73.7125, desc: "Rajasthan (Udaipur)" },
  { name: "Deer", type: "deer", lat: 25.3176, lng: 82.9739, desc: "Uttar Pradesh (Varanasi)" },
  { name: "Leopard", type: "leopard", lat: 11.1271, lng: 78.6569, desc: "Tamil Nadu (Anaimalai)" },
  { name: "Dog", type: "dog", lat: 15.3173, lng: 75.7139, desc: "Karnataka (Hubli)" },
  { name: "Tiger", type: "tiger", lat: 24.5854, lng: 73.7125, desc: "Rajasthan (Sariska)" },
  { name: "Elephant", type: "elephant", lat: 27.0238, lng: 74.2179, desc: "Rajasthan (Jaipur)" },
  { name: "Lion", type: "lion", lat: 23.6102, lng: 85.2799, desc: "Jharkhand (Dalma WLS)" },
  { name: "Dog", type: "dog", lat: 17.1232, lng: 79.2088, desc: "Telangana (Hyderabad)" },
  { name: "Deer", type: "deer", lat: 23.8315, lng: 91.2868, desc: "Tripura (Sepahijala)" },
  { name: "Leopard", type: "leopard", lat: 25.4670, lng: 91.3662, desc: "Meghalaya (Shillong)" },
  // Add more for each state as needed
];

export default function WildlifeMap() {
  return (
    <div style={{margin:'32px 0', background:'#fff', borderRadius:18, boxShadow:'0 2px 12px rgba(0,0,0,0.10)', padding:24}}>
      <h3 style={{color:'#007bff', marginBottom:16}}>Wildlife Activity Map (Static)</h3>
      <MapContainer center={INDIA_CENTER} zoom={5.2} style={{ height: "380px", width: "100%", borderRadius:14 }} maxBounds={INDIA_BOUNDS} minZoom={4} maxZoom={16}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {staticAnimals.map((animal, idx) => (
          <Marker key={animal.type+idx} position={[animal.lat, animal.lng]} icon={animalIcons[animal.type] || animalIcons.tiger}>
            <Popup>
              <div style={{textAlign:'center'}}>
                <b>{animal.name}</b><br/>
                <span style={{fontSize:13}}>{animal.desc}</span>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <div style={{marginTop:8, color:'#888', fontSize:13}}>
        This map shows static locations of tigers, lions, elephants, leopards, deer, and dogs across Indian states.<br/>
        Icons are for illustration. For real-time, connect to live detection sources.
      </div>
    </div>
  );
}
