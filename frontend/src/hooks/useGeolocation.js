import { useEffect, useState } from "react";

export default function useGeolocation() {
  const [coords, setCoords] = useState({ lat: null, lng: null });
  useEffect(() => {
    if (!navigator.geolocation) return;
    const geoSuccess = (pos) => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    };
    const geoError = () => {
      setCoords({ lat: null, lng: null });
    };
    const watcher = navigator.geolocation.watchPosition(geoSuccess, geoError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 10000,
    });
    return () => navigator.geolocation.clearWatch(watcher);
  }, []);
  return coords;
}
