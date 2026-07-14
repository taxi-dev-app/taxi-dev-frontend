'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';

interface RouteStop {
  label: 'Pickup' | 'Dropoff' | 'Waypoint';
  address: string;
  time?: string;
  done?: boolean;
  lat?: number;
  lng?: number;
}

interface CambodiaRideMapProps {
  stops: RouteStop[];
  rideStatus: string;
  progress?: number;
}

// Custom markers using pulsing SVG and styles
const createCustomIcon = (label: 'Pickup' | 'Dropoff' | 'Waypoint', done?: boolean) => {
  let color = '#8b5cf6'; // violet-500
  let ringColor = 'rgba(139, 92, 246, 0.35)';
  
  if (label === 'Pickup') {
    color = done ? '#059669' : '#10b981'; // emerald-600 vs emerald-500
    ringColor = 'rgba(16, 185, 129, 0.35)';
  } else if (label === 'Dropoff') {
    color = done ? '#2563eb' : '#3b82f6'; // blue-600 vs blue-500
    ringColor = 'rgba(59, 130, 246, 0.35)';
  }

  return L.divIcon({
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;">
        <div style="position: absolute; width: 32px; height: 32px; border-radius: 50%; background-color: ${ringColor}; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="position: relative; width: 22px; height: 22px; border-radius: 50%; border: 2.5px solid #ffffff; background-color: ${color}; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2), 0 2px 4px -1px rgba(0, 0, 0, 0.1);">
          <div style="width: 6px; height: 6px; border-radius: 50%; background-color: #ffffff;"></div>
        </div>
      </div>
    `,
    className: 'custom-map-marker-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

const carIcon = L.divIcon({
  html: `
    <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px;">
      <div style="position: absolute; width: 36px; height: 36px; border-radius: 50%; background-color: rgba(118, 224, 38, 0.35); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
      <div style="position: relative; width: 26px; height: 26px; border-radius: 50%; border: 2px solid #76e026; background-color: #0c192c; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(118, 224, 38, 0.4);">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#76e026" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;">
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9C2 11.1 2 11.3 2 11.5V16c0 .6.4 1 1 1h2" />
          <circle cx="7" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
        </svg>
      </div>
    </div>
  `,
  className: 'custom-map-car-icon',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

// Component to handle map view updates dynamically
function ChangeMapView({ stops }: { stops: RouteStop[] }) {
  const map = useMap();

  useEffect(() => {
    const validStops = stops.filter((s) => s.lat !== undefined && s.lng !== undefined);
    if (validStops.length === 0) return;

    if (validStops.length === 1) {
      map.setView([validStops[0].lat!, validStops[0].lng!], 14);
    } else {
      const bounds = L.latLngBounds(validStops.map((s) => [s.lat!, s.lng!]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [stops, map]);

  return null;
}

export default function CambodiaRideMap({ stops, rideStatus, progress }: CambodiaRideMapProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Detect dark mode initially
    setIsDark(document.documentElement.classList.contains('dark'));

    // Set up MutationObserver to detect theme changes on HTML tag
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'class') {
          setIsDark(document.documentElement.classList.contains('dark'));
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  const validStops = stops.filter((s) => s.lat !== undefined && s.lng !== undefined);
  const coordinates = validStops.map((s) => [s.lat!, s.lng!] as [number, number]);

  // Interpolate car position along segments relative to progress (0-100)
  let carPosition: [number, number] | null = null;
  if (rideStatus === 'Active' && coordinates.length >= 2 && progress !== undefined) {
    const pct = progress / 100;
    let totalDist = 0;
    const segments: { p1: [number, number]; p2: [number, number]; dist: number }[] = [];
    
    for (let i = 0; i < coordinates.length - 1; i++) {
      const p1 = coordinates[i];
      const p2 = coordinates[i + 1];
      const d = Math.sqrt(Math.pow(p2[0] - p1[0], 2) + Math.pow(p2[1] - p1[1], 2));
      segments.push({ p1, p2, dist: d });
      totalDist += d;
    }
    
    if (totalDist > 0) {
      const targetDist = totalDist * pct;
      let accDist = 0;
      let found = false;
      for (const seg of segments) {
        if (accDist + seg.dist >= targetDist) {
          const segPct = (targetDist - accDist) / seg.dist;
          const lat = seg.p1[0] + (seg.p2[0] - seg.p1[0]) * segPct;
          const lng = seg.p1[1] + (seg.p2[1] - seg.p1[1]) * segPct;
          carPosition = [lat, lng];
          found = true;
          break;
        }
        accDist += seg.dist;
      }
      if (!found) {
        carPosition = coordinates[coordinates.length - 1];
      }
    } else {
      carPosition = coordinates[0];
    }
  }

  // Center map on the first stop or default to Phnom Penh center
  const centerPosition: [number, number] = coordinates.length > 0 
    ? coordinates[0] 
    : [11.5564, 104.9282];

  // Tile layers from CartoDB
  const lightTileUrl = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  const darkTileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

  // Polyline color depending on ride status
  let polylineColor = '#f59e0b'; // Amber
  if (rideStatus === 'Active') polylineColor = '#10b981'; // Emerald
  else if (rideStatus === 'Disputed') polylineColor = '#f97316'; // Orange
  else if (rideStatus === 'Completed') polylineColor = '#3b82f6'; // Blue
  else if (rideStatus === 'Cancelled') polylineColor = '#ef4444'; // Red

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200/50 dark:border-slate-800/60 shadow-inner" style={{ aspectRatio: '16/7', minHeight: '300px' }}>
      <MapContainer
        center={centerPosition}
        zoom={13}
        style={{ height: '100%', width: '100%', zIndex: 1 }}
        zoomControl={false}
      >
        <TileLayer
          url={isDark ? darkTileUrl : lightTileUrl}
          attribution={attribution}
        />
        
        {coordinates.length > 1 && (
          <Polyline
            positions={coordinates}
            color={polylineColor}
            weight={4}
            opacity={0.8}
            dashArray={rideStatus === 'Active' ? '8, 8' : undefined}
          />
        )}

        {validStops.map((stop, idx) => (
          <Marker
            key={`${stop.address}-${idx}`}
            position={[stop.lat!, stop.lng!]}
            icon={createCustomIcon(stop.label, stop.done)}
          />
        ))}

        {carPosition && (
          <Marker
            position={carPosition}
            icon={carIcon}
          />
        )}

        <ChangeMapView stops={stops} />
      </MapContainer>
    </div>
  );
}
