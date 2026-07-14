'use client';

import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import { Activity, Star, Phone, Clock, Shield, X, Car, Users as UsersIcon } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { api } from '@/lib/axios';

// ─── Vehicle SVG Icons ────────────────────────────────────────────────────────
// Private Ride — green sedan car
// Private Ride — top-down sedan car
const PRIVATE_CAR_SVG = (color: string) => `
  <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" width="32" height="32" style="overflow: visible;">
    <!-- Directional Navigation Wedge -->
    <path d="M16 2 L22 11 L16 8.5 L10 11 Z" fill="${color}" stroke="#ffffff" stroke-width="1" stroke-linejoin="round" />
    
    <!-- Outer Glow Circle -->
    <circle cx="16" cy="19" r="11" fill="none" stroke="${color}" stroke-width="1" opacity="0.3" />
    
    <!-- Main Pin Circle -->
    <circle cx="16" cy="19" r="9.5" fill="${color}" stroke="#ffffff" stroke-width="1.5" />
    
    <!-- Car Front Silhouette -->
    <path d="M12 16.5 L13.5 13.5 H18.5 L20 16.5 Z" fill="#ffffff" />
    <path d="M10 16.5 H22 C23 16.5 23.5 17 23.5 18 L23.5 19.5 C23.5 20.8 22.5 21.2 21.5 21.2 H10.5 C9.5 21.2 8.5 20.8 8.5 19.5 L8.5 18 C8.5 17 9 16.5 10 16.5 Z" fill="#ffffff" />
    <circle cx="12" cy="21" r="1.2" fill="${color}" />
    <circle cx="20" cy="21" r="1.2" fill="${color}" />
  </svg>`;

// Shared Ride — top-down van/bus
const SHARED_BUS_SVG = (color: string) => `
  <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" width="32" height="32" style="overflow: visible;">
    <!-- Directional Navigation Wedge -->
    <path d="M16 2 L22 11 L16 8.5 L10 11 Z" fill="${color}" stroke="#ffffff" stroke-width="1" stroke-linejoin="round" />
    
    <!-- Outer Glow Circle -->
    <circle cx="16" cy="19" r="11" fill="none" stroke="${color}" stroke-width="1" opacity="0.3" />
    
    <!-- Main Pin Circle -->
    <circle cx="16" cy="19" r="9.5" fill="${color}" stroke="#ffffff" stroke-width="1.5" />
    
    <!-- Bus/Van Front Silhouette -->
    <rect x="9.5" y="13.5" width="13" height="8" rx="1.5" fill="#ffffff" />
    <rect x="11" y="15" width="4" height="2.5" rx="0.5" fill="${color}" />
    <rect x="17" y="15" width="4" height="2.5" rx="0.5" fill="${color}" />
    <rect x="10.5" y="19" width="2" height="1" fill="#ffeb3b" />
    <rect x="19.5" y="19" width="2" height="1" fill="#ffeb3b" />
  </svg>`;

// React components of the visual icons for list and filters
const PrivateCarIcon = ({ className, color = '#16a34a' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 40 20" xmlns="http://www.w3.org/2000/svg" className={className} fill="none">
    <path d="M8 9 L12 4 H28 L32 9" stroke={color} strokeWidth="1.5" strokeLinejoin="round"/>
    <rect x="3" y="9" width="34" height="8" rx="2.5" fill={color}/>
    <rect x="13" y="5" width="14" height="4.5" rx="1" fill="white" opacity="0.75"/>
    <circle cx="10" cy="17" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
    <circle cx="30" cy="17" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
    <rect x="3" y="11" width="5" height="3" rx="1" fill="white" opacity="0.5"/>
    <rect x="32" y="11" width="5" height="3" rx="1" fill="white" opacity="0.5"/>
  </svg>
);

const SharedBusIcon = ({ className, color = '#2563eb' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 46 22" xmlns="http://www.w3.org/2000/svg" className={className} fill="none">
    <rect x="2" y="4" width="42" height="14" rx="3" fill={color}/>
    <rect x="4" y="7" width="12" height="7" rx="1" fill="white" opacity="0.8"/>
    <rect x="18" y="7" width="12" height="7" rx="1" fill="white" opacity="0.8"/>
    <rect x="32" y="7" width="8" height="7" rx="1" fill="white" opacity="0.8"/>
    <circle cx="10" cy="18" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
    <circle cx="36" cy="18" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
    <rect x="2" y="11" width="4" height="4" rx="1" fill="white" opacity="0.4"/>
    <rect x="40" y="11" width="4" height="4" rx="1" fill="white" opacity="0.4"/>
  </svg>
);

// Map center: Phnom Penh, Cambodia
const PHNOM_PENH: [number, number] = [11.5564, 104.9282];

// Cambodian names for mock drivers
const CAMBODIAN_NAMES = [
  'Sophea Keo', 'Dara Chan', 'Bopha Lim', 'Virak Heng', 'Chanthy Ros',
  'Sokha Pich', 'Ratha Mao', 'Leakena Sok', 'Piseth Nhem', 'Sreymom Tan',
  'Vuthy Kong', 'Chanthou Sar', 'Kosal Oun', 'Phally Vong', 'Bunna Yem',
  'Seiha Chum', 'Devi Khlok', 'Raksmey Sim', 'Sothea Pov', 'Malai Ek',
  'Lyna Chea', 'Thy Chhun', 'Sophy Vann', 'Kimhean Nov', 'Brathana Mam',
];

const PLATE_PREFIXES = ['PP', 'KP', 'SR', 'TK', 'ST'];

const MAP_TILE_LAYERS = {
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
} as const;

// Generate mock drivers with rich profile data
const generateMockDrivers = (count: number) => {
  return Array.from({ length: count }).map((_, i) => {
    const isShared = i % 3 === 0;  // every 3rd vehicle is shared
    const seatsTotal = isShared ? 6 : 4;
    const seatsBooked = isShared ? Math.floor(Math.random() * 5) + 1 : (Math.random() > 0.4 ? 1 : 0);
    const heading = Math.floor(Math.random() * 360);
    return {
      id: i,
      name: CAMBODIAN_NAMES[i % CAMBODIAN_NAMES.length],
      lat: PHNOM_PENH[0] + (Math.random() - 0.5) * 0.08,
      lng: PHNOM_PENH[1] + (Math.random() - 0.5) * 0.08,
      moving: Math.random() > 0.3,
      status: 'in-ride' as 'available' | 'busy' | 'in-ride',
      category: isShared ? 'shared' : 'private' as 'private' | 'shared',
      type: isShared ? 'tuktuk' : 'car' as 'car' | 'tuktuk',
      rating: (3.8 + Math.random() * 1.2).toFixed(1),
      trips: Math.floor(120 + Math.random() * 880),
      phone: `+855 ${Math.floor(10 + Math.random() * 89)} ${Math.floor(100000 + Math.random() * 899999)}`,
      plate: `${PLATE_PREFIXES[Math.floor(Math.random() * PLATE_PREFIXES.length)]}-${Math.floor(1000 + Math.random() * 8999)}`,
      vehicle: isShared
        ? ['Toyota Hiace', 'Toyota Alphard', 'Hyundai Staria'][Math.floor(Math.random() * 3)]
        : ['Toyota Camry', 'Honda Civic', 'Hyundai Sonata', 'Kia Cerato'][Math.floor(Math.random() * 4)],
      joinedDaysAgo: Math.floor(30 + Math.random() * 700),
      verified: Math.random() > 0.2,
      avatarColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'][i % 7],
      initials: '',
      speed: 0,
      heading,
      fuelLevel: Math.floor(35 + Math.random() * 60),
      acceptanceRate: Math.floor(82 + Math.random() * 18),
      seatsTotal,
      seatsBooked,
      recentTrips: [
        { from: 'Toul Kork', to: 'Phnom Penh Center', time: '10 mins ago', fare: '$4.50' },
        { from: 'Wat Phnom', to: 'PNH Airport', time: '1 hour ago', fare: '$8.00' },
        { from: 'BKK1 Area', to: 'Diamond Island', time: '3 hours ago', fare: '$3.50' }
      ].slice(0, 2 + Math.floor(Math.random() * 2))
    };
  }).map(d => ({
    ...d,
    status: d.moving ? 'in-ride' : Math.random() > 0.74 ? 'busy' : 'available',
    initials: d.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase(),
    speed: d.moving ? Math.floor(15 + Math.random() * 45) : 0,
  }));
};

const createVehicleIcon = (category: 'private' | 'shared', moving: boolean, hovered: boolean, heading = 0) => {
  const isShared = category === 'shared';
  const color = hovered ? '#f59e0b' : isShared ? '#3b82f6' : '#10b981';
  const svgContent = isShared ? SHARED_BUS_SVG(color) : PRIVATE_CAR_SVG(color);
  const w = 32;
  const h = 32;

  const html = `
    <div style="
      position:relative;
      display:inline-flex;
      flex-direction:column;
      align-items:center;
      filter: drop-shadow(0 4px 10px ${isShared ? 'rgba(59,130,246,0.35)' : 'rgba(16,185,129,0.35)'}${hovered ? ') drop-shadow(0 0 12px rgba(245,158,11,0.5)' : ''});
      transform: rotate(${heading}deg) ${hovered ? 'scale(1.2)' : moving ? 'scale(1.05)' : 'scale(1)'};
      transform-origin: 16px 19px;
      transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    ">
      ${svgContent}
      ${moving ? `<div style="
        position:absolute;
        top:2px;right:2px;
        width:7.5px;height:7.5px;
        border-radius:50%;
        background:#22c55e;
        border:1.5px solid white;
        box-shadow: 0 0 8px #22c55e;
      "></div>` : ''}
    </div>`;

  return L.divIcon({
    html,
    className: 'custom-vehicle-icon',
    iconSize: [w, h],
    iconAnchor: [16, 19],
  });
};


function MapController({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 15, { animate: true });
    }
  }, [center, map]);
  return null;
}

// Inner component to handle marker events
type Driver = ReturnType<typeof generateMockDrivers>[0];

function DriverMarker({ driver, onHover, onLeave, onClick }: {
  driver: Driver;
  onHover: (d: Driver) => void;
  onLeave: () => void;
  onClick: (d: Driver) => void;
}) {
  const markerRef = useRef<L.Marker>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const handleMouseOver = () => {
      setHovered(true);
      onHover(driver);
    };
    const handleMouseOut = () => {
      setHovered(false);
      onLeave();
    };
    const handleClick = () => {
      onClick(driver);
    };

    marker.on('mouseover', handleMouseOver);
    marker.on('mouseout', handleMouseOut);
    marker.on('click', handleClick);

    return () => {
      marker.off('mouseover', handleMouseOver);
      marker.off('mouseout', handleMouseOut);
      marker.off('click', handleClick);
    };
  }, [driver, onHover, onLeave, onClick]);

  // Update icon when hovered or heading state changes
  useEffect(() => {
    const marker = markerRef.current;
    if (marker) {
      marker.setIcon(createVehicleIcon(driver.category, driver.moving, hovered, driver.heading));
    }
  }, [hovered, driver.category, driver.moving, driver.heading]);

  return (
    <Marker
      ref={markerRef}
      position={[driver.lat, driver.lng]}
      icon={createVehicleIcon(driver.category, driver.moving, false, driver.heading)}
    >
      <Popup className="custom-leaflet-popup">
        <div className="p-2 space-y-1.5 min-w-[150px] text-xs">
          <div className="flex justify-between items-center border-b pb-1">
            <span className="font-bold text-slate-900 dark:text-white">
              {driver.category === 'shared' ? '🚐 Shared Van' : '🚕 Private Taxi'}
            </span>
            <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">
              {driver.plate}
            </span>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Driver: <strong className="text-slate-800 dark:text-slate-200">{driver.name}</strong></p>
            <p className="text-slate-500 dark:text-slate-400">Vehicle: <strong className="text-slate-800 dark:text-slate-200">{driver.vehicle}</strong></p>
            <p className="text-slate-500 dark:text-slate-400">Status: <strong className={driver.status === 'in-ride' ? 'text-blue-500' : 'text-emerald-500'}>{driver.status === 'in-ride' ? 'On Trip' : 'Available'}</strong></p>
            <p className="text-slate-500 dark:text-slate-400">Speed: <strong className="text-slate-800 dark:text-slate-200">{driver.speed} km/h</strong></p>
          </div>
          <div className="pt-1 border-t flex justify-between items-center font-semibold text-[11px]">
            <span className="text-slate-500">Seats Booked:</span>
            <span className="text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              {driver.seatsBooked} / {driver.seatsTotal}
            </span>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default function LiveMapComponent() {
  const { theme } = useTheme();
  const tileLayer = MAP_TILE_LAYERS[theme];
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [hoveredDriver, setHoveredDriver] = useState<Driver | null>(null);
  const [pinnedDriver, setPinnedDriver] = useState<Driver | null>(null);
  
  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'busy' | 'in-ride'>('all');
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'car' | 'tuktuk'>('all');

  const fetchLiveDrivers = async () => {
    try {
      const response = await api.get('/api/fleet/drivers');
      const dbDrivers = response.data;
      
      const mappedDbDrivers = dbDrivers.map((d: any) => {
        const isTuktuk = d.vehicle.toLowerCase().includes('tuktuk') || d.vehicle.toLowerCase().includes('bajaj');
        const moving = d.status === 'BUSY';
        const status = d.status === 'BUSY' ? 'in-ride' : (d.status === 'ONLINE' ? 'available' : 'busy');
        
        return {
          id: d.id,
          name: d.name,
          lat: d.latitude,
          lng: d.longitude,
          moving,
          status,
          category: isTuktuk ? 'shared' : 'private',
          type: isTuktuk ? 'tuktuk' : 'car',
          rating: '4.9',
          trips: 154,
          phone: d.phone,
          plate: d.plate,
          vehicle: d.vehicle,
          joinedDaysAgo: 12,
          verified: true,
          avatarColor: '#10b981',
          initials: d.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase(),
          speed: moving ? 35 : 0,
          heading: 90,
          fuelLevel: 85,
          acceptanceRate: 98,
          seatsTotal: isTuktuk ? 3 : 4,
          seatsBooked: moving ? 1 : 0,
          recentTrips: []
        };
      });

      setDrivers(mappedDbDrivers);
    } catch (err) {
      console.error('Failed to fetch live map drivers:', err);
    }
  };

  useEffect(() => {
    fetchLiveDrivers();
    const interval = setInterval(fetchLiveDrivers, 10000);
    return () => clearInterval(interval);
  }, []);

  // Animate drivers slightly to simulate driving
  useEffect(() => {
    const interval = setInterval(() => {
      setDrivers(prev => prev.map(driver => {
        if (!driver.moving) return driver;
        const speed = Math.floor(15 + Math.random() * 45);
        
        // Convert heading to radians. Math angle starts from East (0 rad) counter-clockwise.
        // Map heading 0 is North (Up), 90 is East (Right).
        const angleRad = (Math.PI / 2) - (driver.heading * Math.PI) / 180;
        
        // speed in km/h, convert to distance per 2 seconds (2s / 3600s = 1/1800 hour)
        const distKm = speed / 1800;
        
        // Convert distance in km to lat/lng degrees
        // 1 degree latitude = 111.111 km
        const deltaLat = (distKm / 111.111) * Math.sin(angleRad);
        // 1 degree longitude = 111.111 * cos(lat) km
        const cosLat = Math.cos((driver.lat * Math.PI) / 180);
        const deltaLng = (distKm / (111.111 * cosLat)) * Math.cos(angleRad);

        const newLat = driver.lat + deltaLat;
        const newLng = driver.lng + deltaLng;
        
        // Randomly turn driver slightly (heading variation +/- 10 degrees)
        const newHeading = (driver.heading + (Math.random() - 0.5) * 20 + 360) % 360;
        
        // Slightly vary battery/fuel levels occasionally
        const newFuel = Math.max(0, driver.fuelLevel - (Math.random() > 0.85 ? 1 : 0));
        
        return { 
          ...driver, 
          lat: newLat, 
          lng: newLng,
          heading: newHeading,
          speed: speed,
          fuelLevel: newFuel
        };
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Update pinned driver's properties when mock simulation ticks
  useEffect(() => {
    if (pinnedDriver) {
      const activeData = drivers.find(d => d.id === pinnedDriver.id);
      if (activeData) {
        setPinnedDriver(activeData);
      }
    }
  }, [drivers, pinnedDriver?.id]);

  // Filtered Drivers
  const filteredDrivers = drivers.filter(d => {
    const matchesSearch = 
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.vehicle.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = 
      statusFilter === 'all' || 
      (statusFilter === 'available' && d.status === 'available') || 
      (statusFilter === 'busy' && d.status === 'busy') || 
      (statusFilter === 'in-ride' && d.status === 'in-ride');

    const matchesVehicle = 
      vehicleFilter === 'all' || 
      d.type === vehicleFilter;

    return matchesSearch && matchesStatus && matchesVehicle;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 h-[780px] items-stretch animate-in fade-in duration-500">
      
      {/* LEFT PANE: LIVE MAP */}
      <div className="live-map-shell lg:col-span-7 xl:col-span-8 relative overflow-hidden z-0 bg-slate-100 dark:bg-slate-950 h-[480px] lg:h-full">
        <MapContainer
          center={PHNOM_PENH}
          zoom={14}
          className={theme === 'dark' ? 'live-map-dark' : 'live-map-light'}
          style={{ height: '100%', width: '100%', zIndex: 0 }}
        >
          <TileLayer
            key={theme}
            attribution={tileLayer.attribution}
            url={tileLayer.url}
          />

          {pinnedDriver && (
            <MapController center={[pinnedDriver.lat, pinnedDriver.lng]} />
          )}

          {drivers.map((driver) => (
            <DriverMarker
              key={driver.id}
              driver={driver}
              onHover={(d) => { if (!pinnedDriver) setHoveredDriver(d); }}
              onLeave={() => { if (!pinnedDriver) setHoveredDriver(null); }}
              onClick={(d) => {
                setPinnedDriver(prev => prev?.id === d.id ? null : d);
                setHoveredDriver(null);
              }}
            />
          ))}
        </MapContainer>

        {/* Hover overlay hint */}
        {!pinnedDriver && hoveredDriver && (
          <div className="absolute top-4 left-4 z-[1000] pointer-events-none animate-in slide-in-from-top-2 duration-200">
            <div className="bg-slate-900/90 dark:bg-slate-950/90 text-white backdrop-blur-md border border-slate-700/50 rounded-xl px-4 py-2 text-xs shadow-xl flex items-center gap-2">
              <span className="font-bold">{hoveredDriver.name}</span>
              <span className="text-[10px] bg-slate-700 px-1.5 py-0.5 rounded font-mono">{hoveredDriver.plate}</span>
              <span className={`h-2 w-2 rounded-full ${hoveredDriver.moving ? 'bg-blue-400' : 'bg-emerald-400'}`} />
            </div>
          </div>
        )}

        {/* Floating Area Status Panel (Repositioned for layout elegance) */}
        <div className="absolute bottom-4 left-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-3 shadow-lg backdrop-blur-md w-[260px] z-[1000]">
          <h4 className="font-bold text-xs mb-2 flex items-center gap-2 text-slate-800 dark:text-slate-100 uppercase tracking-wider">
            <Activity className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" /> Area Status
          </h4>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Phnom Penh Center</span>
              <span className="font-semibold text-emerald-500">Normal</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Airport (PNH)</span>
              <span className="font-semibold text-red-500">Surge (2.5x)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Toul Kork</span>
              <span className="font-semibold text-emerald-500">Normal</span>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
            <span>Vehicles</span>
            <div className="flex items-center gap-2 font-semibold">
              <span className="text-blue-500">{drivers.filter(d => d.status === 'in-ride').length} In Ride</span>
              <span>•</span>
              <span className="text-amber-500">{drivers.filter(d => d.status === 'busy').length} Busy</span>
              <span>•</span>
              <span className="text-emerald-500">{drivers.filter(d => d.status === 'available').length} Free</span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANE: DRIVER DETAILS / FLEET DASHBOARD */}
      <div className="lg:col-span-5 xl:col-span-4 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[620px] lg:h-full overflow-hidden">
        
        {/* IF NO DRIVER PINNED: FLEET LIST VIEW */}
        {!pinnedDriver ? (
          <>
            {/* Header Section */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                  Fleet Control
                </h3>
                <span className="text-xs font-semibold px-2 py-1 rounded bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200/30">
                  {filteredDrivers.length} active
                </span>
              </div>

              {/* Search Field */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search driver, vehicle, plate..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-8 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
                />
                <span className="absolute left-2.5 top-2.5 text-slate-400 dark:text-slate-500">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-3.5 h-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                </span>
              </div>

              {/* Filters */}
              <div className="flex gap-1.5 text-xs">
                {/* Status selector */}
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`flex-1 py-1 rounded font-semibold transition-all border ${
                    statusFilter === 'all'
                      ? 'bg-slate-900 border-slate-900 dark:bg-white dark:border-white text-white dark:text-slate-900 shadow-sm'
                      : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                  }`}
                >
                  All Status
                </button>
                <button
                  onClick={() => setStatusFilter('available')}
                  className={`flex-1 py-1 rounded font-semibold transition-all border ${
                    statusFilter === 'available'
                      ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                      : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  Available
                </button>
                <button
                  onClick={() => setStatusFilter('busy')}
                  className={`flex-1 py-1 rounded font-semibold transition-all border ${
                    statusFilter === 'busy'
                      ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                      : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  Busy
                </button>
                <button
                  onClick={() => setStatusFilter('in-ride')}
                  className={`flex-1 py-1 rounded font-semibold transition-all border ${
                    statusFilter === 'in-ride'
                      ? 'bg-blue-500 border-blue-500 text-white shadow-sm'
                      : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  In Ride
                </button>
              </div>

              {/* Vehicle Type Filters */}
              <div className="flex gap-2 justify-end pt-1 border-t border-slate-100 dark:border-slate-800/50">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider self-center mr-auto">Vehicle Class:</span>
                {['all', 'car', 'tuktuk'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setVehicleFilter(type as any)}
                    className={`text-[10px] font-bold px-2 py-1 rounded capitalize transition-all flex items-center gap-1.5 ${
                      vehicleFilter === type
                        ? 'bg-brand-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {type === 'all' ? (
                      'All'
                    ) : type === 'car' ? (
                      <>
                        <PrivateCarIcon className="w-5 h-auto max-h-3" color={vehicleFilter === 'car' ? '#ffffff' : '#16a34a'} />
                        <span>Private</span>
                      </>
                    ) : (
                      <>
                        <SharedBusIcon className="w-5.5 h-auto max-h-3" color={vehicleFilter === 'tuktuk' ? '#ffffff' : '#2563eb'} />
                        <span>Shared</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDrivers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500 gap-3">
                  <div className="h-10 w-10 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center">
                    <Activity className="h-5 w-5 stroke-1" />
                  </div>
                  <p className="text-xs font-semibold">No active vehicles match your criteria</p>
                </div>
              ) : (
                filteredDrivers.map(d => {
                  const isHovered = hoveredDriver?.id === d.id;
                  return (
                    <div
                      key={d.id}
                      onClick={() => {
                        setPinnedDriver(d);
                        setHoveredDriver(null);
                      }}
                      className={`p-3.5 flex items-center gap-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all ${
                        isHovered ? 'bg-slate-50 dark:bg-slate-800/30' : ''
                      }`}
                    >
                      {/* Initials Avatar */}
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-md flex-shrink-0"
                        style={{ background: `linear-gradient(135deg, ${d.avatarColor}, ${d.avatarColor}99)` }}
                      >
                        {d.initials}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 justify-between">
                          <span className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">{d.name}</span>
                          <span className="text-[9px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded border border-slate-200/50 dark:border-slate-700/50">
                            {d.plate}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 flex items-center gap-2">
                          {d.category === 'private' ? (
                            <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                              <PrivateCarIcon className="w-5.5 h-auto max-h-3" color="#16a34a" />
                              <span>Private</span>
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
                              <SharedBusIcon className="w-6 h-auto max-h-3" color="#2563eb" />
                              <span>Shared</span>
                            </span>
                          )}
                          <span>•</span>
                          <span className="truncate">{d.vehicle}</span>
                        </div>
                      </div>

                      {/* Right indicator */}
                      <div className="flex flex-col items-end gap-1.5">
                        <span className={`h-2 w-2 rounded-full inline-block ${
                          d.status === 'in-ride'
                            ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]'
                            : d.status === 'busy'
                            ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                            : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                        }`} />
                        <div className="flex items-center gap-0.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                          <span>{d.rating}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            
            {/* Tooltip Footer */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/20 border-t border-slate-100 dark:border-slate-800 text-center text-[10px] text-slate-400 font-medium">
              Click a driver in the list or a vehicle on the map to inspect details
            </div>
          </>
        ) : (
          
          /* IF DRIVER PINNED: RICH DETAILS VIEW */
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header back button */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-900/50">
              <button
                onClick={() => setPinnedDriver(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-3.5 h-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </svg>
              </button>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Vehicle & Driver Profile</h3>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 ml-auto">ACTIVE FEED</span>
            </div>

            {/* Scrollable details contents */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              
              {/* Profile Card Banner */}
              <div className="p-4 flex items-center gap-4 bg-gradient-to-br from-slate-50/20 to-brand-50/10 dark:from-slate-900/10 dark:to-brand-950/5">
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center text-white font-black text-lg shadow-lg flex-shrink-0 animate-in zoom-in-50 duration-300"
                  style={{ background: `linear-gradient(135deg, ${pinnedDriver.avatarColor}, ${pinnedDriver.avatarColor}cc)` }}
                >
                  {pinnedDriver.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-bold text-base text-slate-900 dark:text-white truncate">{pinnedDriver.name}</h4>
                    {pinnedDriver.verified && (
                      <span className="text-emerald-500 flex-shrink-0" title="KYC Verified">
                        <Shield className="h-4 w-4 fill-emerald-500/10" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full text-white ${
                      pinnedDriver.status === 'in-ride'
                        ? 'bg-blue-500'
                        : pinnedDriver.status === 'busy'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}>
                      <span className="h-1 w-1 rounded-full bg-white inline-block animate-pulse" />
                      {pinnedDriver.status === 'in-ride' ? 'In Ride' : pinnedDriver.status === 'busy' ? 'Busy' : 'Available'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: #{pinnedDriver.id + 5000}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons Panel */}
              <div className="px-4 py-3 bg-slate-50/50 dark:bg-slate-800/10 flex gap-2">
                <button
                  onClick={() => alert(`Calling ${pinnedDriver.name} at ${pinnedDriver.phone}...`)}
                  className="flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-brand-950/20 hover:text-brand-600 dark:hover:text-brand-400 transition-all shadow-sm active:scale-95 duration-150"
                >
                  <Phone className="h-4 w-4 mb-1 text-slate-400" />
                  <span className="text-[10px] font-bold">Call</span>
                </button>
                <button
                  onClick={() => alert(`Opening chat box with ${pinnedDriver.name}...`)}
                  className="flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-brand-950/20 hover:text-brand-600 dark:hover:text-brand-400 transition-all shadow-sm active:scale-95 duration-150"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-4 w-4 mb-1 text-slate-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-1.074-.83l1.207-4.961C4.305 13.917 3.75 12.011 3.75 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                  </svg>
                  <span className="text-[10px] font-bold">Message</span>
                </button>
                <button
                  onClick={() => alert(`EMERGENCY: SOS notification pushed to ${pinnedDriver.name}!`)}
                  className="flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 transition-all shadow-sm active:scale-95 duration-150"
                >
                  <Shield className="h-4 w-4 mb-1 text-slate-400" />
                  <span className="text-[10px] font-bold">SOS Alert</span>
                </button>
                <button
                  onClick={() => alert(`Driver ${pinnedDriver.name} is flagged for inspection.`)}
                  className="flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-950/20 hover:text-orange-600 dark:hover:text-orange-400 transition-all shadow-sm active:scale-95 duration-150"
                >
                  <X className="h-4 w-4 mb-1 text-slate-400" />
                  <span className="text-[10px] font-bold">Flag</span>
                </button>
              </div>

              {/* Statistics Grid */}
              <div className="p-4 grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5 uppercase tracking-wider">Completed Trips</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Car className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    {pinnedDriver.trips} rides
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5 uppercase tracking-wider">Average Rating</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                    {pinnedDriver.rating} <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5 uppercase tracking-wider">Acceptance Rate</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-emerald-500" />
                    {pinnedDriver.acceptanceRate}%
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5 uppercase tracking-wider">Active Period</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-blue-500" />
                    {pinnedDriver.joinedDaysAgo} days
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50 col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5 uppercase tracking-wider">Seat Occupancy (Booked / Available)</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <UsersIcon className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                      <span>{pinnedDriver.seatsBooked} / {pinnedDriver.seatsTotal} Seats booked</span>
                    </span>
                    <span className="text-xs text-slate-450 dark:text-slate-400 font-normal">
                      ({pinnedDriver.seatsTotal - pinnedDriver.seatsBooked} available)
                    </span>
                  </span>
                </div>
              </div>

              {/* Vehicle Specifications */}
              <div className="p-4">
                <h5 className="font-bold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">Vehicle particulars</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {pinnedDriver.category === 'private' ? (
                        <PrivateCarIcon className="w-7 h-auto" color="#16a34a" />
                      ) : (
                        <SharedBusIcon className="w-8 h-auto" color="#2563eb" />
                      )}
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{pinnedDriver.vehicle}</span>
                    </div>
                    <span className="font-mono text-[10px] font-black text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200/50 dark:border-slate-700/50 shadow-sm">
                      {pinnedDriver.plate}
                    </span>
                  </div>

                  {/* Fuel / Battery Gauge HUD */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wider">{pinnedDriver.type === 'car' ? '🛢️ Fuel Reserves' : '🔋 Battery Reserves'}</span>
                      <span className={`${pinnedDriver.fuelLevel > 40 ? 'text-emerald-500' : 'text-amber-500'} font-mono`}>
                        {pinnedDriver.fuelLevel}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-200/30 dark:border-slate-700/30">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          pinnedDriver.type === 'car'
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-500 shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                            : 'bg-gradient-to-r from-emerald-500 to-green-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                        }`}
                        style={{ width: `${pinnedDriver.fuelLevel}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Telemetry */}
              <div className="p-4 bg-slate-50/50 dark:bg-slate-800/10">
                <h5 className="font-bold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Live Telemetry</h5>
                <div className="grid grid-cols-2 gap-3.5 text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 dark:text-slate-500 text-[10px]">Real-time Speed</span>
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <span className={`inline-block h-2 w-2 rounded-full ${pinnedDriver.speed > 0 ? 'bg-blue-500 animate-pulse' : 'bg-slate-400'}`} />
                      {pinnedDriver.speed} km/h
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 dark:text-slate-500 text-[10px]">GPS Coordinates</span>
                    <span className="font-mono text-[10px] font-bold text-slate-800 dark:text-slate-100 truncate">
                      {pinnedDriver.lat.toFixed(5)}°, {pinnedDriver.lng.toFixed(5)}°
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 dark:text-slate-500 text-[10px]">Connection Strength</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-[11px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-ping" />
                      4G (Active)
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 dark:text-slate-500 text-[10px]">Active Phone Line</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono text-[10px]">
                      {pinnedDriver.phone}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recent Trips Log */}
              <div className="p-4">
                <h5 className="font-bold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Historical Logs (Today)</h5>
                <div className="relative border-l-2 border-slate-200 dark:border-slate-800 pl-4.5 space-y-4">
                  {pinnedDriver.recentTrips.map((trip, idx) => (
                    <div key={idx} className="relative text-xs">
                      {/* Timeline dot */}
                      <div className="absolute -left-[24px] top-1 h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700 border-2 border-white dark:border-slate-900" />
                      <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        <span className="truncate pr-2">{trip.from} ➔ {trip.to}</span>
                        <span className="text-brand-600 dark:text-brand-400 font-mono flex-shrink-0">{trip.fare}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                        Trip Completed • {trip.time}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}
      </div>

    </div>
  );
}
