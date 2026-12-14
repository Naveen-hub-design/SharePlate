import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, 
  Radio, 
  Car, 
  Bike, 
  Building2, 
  Clock, 
  ShieldCheck, 
  Thermometer, 
  Flame, 
  Layers, 
  RefreshCw, 
  LocateFixed, 
  Navigation, 
  Maximize2, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  ExternalLink,
  Utensils,
  Box,
  Mountain
} from 'lucide-react';
import { CityMap, type CityMapStyle, type CityMapMarker, type CityMapRoute, type CityMapCircle } from '../components/CityMap';
import { routeApi } from '../api/client';
import type { Donation } from '../types';
import { RescueRouteModal } from '../components/RescueRouteModal';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

// Custom HTML marker templates for CityMap
const createDonationHtml = (category: string, isUrgent: boolean) => {
  let emoji = '🍲';
  let bgColor = '#DC2626';
  if (category === 'BAKERY_AND_BREAD') { emoji = '🥖'; bgColor = '#D97706'; }
  else if (category === 'FRESH_PRODUCE') { emoji = '🥗'; bgColor = '#16A34A'; }
  else if (category === 'PACKAGED_GOODS') { emoji = '📦'; bgColor = '#2563EB'; }
  else if (category === 'DAIRY_PRODUCTS') { emoji = '🥛'; bgColor = '#0284C7'; }

  const ringHtml = isUrgent
    ? `<span style="position: absolute; top: -5px; right: -5px; width: 14px; height: 14px; border-radius: 50%; background-color: #EF4444; border: 2px solid white; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>`
    : '';

  return `<div style="position: relative; background-color: ${bgColor}; width: 38px; height: 38px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; font-size: 18px; cursor: pointer;">${emoji}${ringHtml}</div>`;
};

const ngoMarkerHtml = `<div style="background-color: #1B4332; width: 36px; height: 36px; border-radius: 12px; border: 3px solid white; box-shadow: 0 4px 12px rgba(27,67,50,0.45); display: flex; align-items: center; justify-content: center; color: white; font-size: 17px; cursor: pointer;">🏢</div>`;

const vehicleVanHtml = `<div style="background-color: #0284C7; width: 40px; height: 40px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 14px rgba(2,132,199,0.5); display: flex; align-items: center; justify-content: center; color: white; font-size: 18px; cursor: pointer;">🚐</div>`;

const vehicleBikeHtml = `<div style="background-color: #7C3AED; width: 36px; height: 36px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 12px rgba(124,58,237,0.5); display: flex; align-items: center; justify-content: center; color: white; font-size: 17px; cursor: pointer;">🛵</div>`;

const userBeaconHtml = `<div style="position: relative; width: 24px; height: 24px; background: #059669; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 16px rgba(5, 150, 105, 0.9);"><div style="position: absolute; transform: scale(2.4); width: 100%; height: 100%; border-radius: 50%; background: rgba(5, 150, 105, 0.25); animation: ping 2s infinite;"></div></div>`;

export const LiveMapPage: React.FC = () => {
  const [radarData, setRadarData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [mapCenter, setMapCenter] = useState<[number, number]>([12.9716, 77.5946]);
  const [zoomLevel, setZoomLevel] = useState(13);

  // Layers toggle
  const [showCouriers, setShowCouriers] = useState(true);
  const [showDonations, setShowDonations] = useState(true);
  const [showNGOs, setShowNGOs] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [mapStyle, setMapStyle] = useState<CityMapStyle>('street');
  const [enable3DBuildings, setEnable3DBuildings] = useState(true);
  const [enable3DTerrain, setEnable3DTerrain] = useState(false);

  // Sidebar toggle
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'donations' | 'couriers'>('donations');

  // Selected for Route or Focus
  const [selectedEntity, setSelectedEntity] = useState<any>(null);
  const [routeModalDonation, setRouteModalDonation] = useState<Donation | null>(null);

  // User location
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const fetchRadar = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await routeApi.getLiveRadar();
      setRadarData(res.data);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error(err);
      if (!silent) toast.error('Failed to connect to live rescue radar.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchRadar();
    // Live heartbeat polling every 10 seconds
    const interval = setInterval(() => {
      fetchRadar(true);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleAcquireGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    toast.loading('Acquiring high-accuracy GPS coordinates...', { id: 'radar-gps' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        toast.dismiss('radar-gps');
        toast.success('Radar centered on your live GPS position!');
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setMapCenter(coords);
        setUserLocation({ lat: coords[0], lng: coords[1] });
      },
      (err) => {
        toast.dismiss('radar-gps');
        toast.error(`GPS Error: ${err.message}`);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const getTileUrl = () => '';

  const formatCountdown = (totalSec: number) => {
    if (totalSec <= 0) return 'Expired';
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m remaining`;
    return `${mins}m ${secs}s remaining`;
  };

  return (
    <div className="relative w-full h-[calc(100vh-80px)] overflow-hidden flex flex-col bg-stone-900 text-stone-100 font-sans">
      {/* Top Operations Header Bar */}
      <div className="h-14 bg-stone-950/95 border-b border-stone-800 px-4 sm:px-6 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            LIVE RADAR
          </div>
          <span className="text-sm font-extrabold tracking-wide font-heading text-white hidden sm:inline">
            Bengaluru Food Rescue Operations Mesh
          </span>
          <span className="text-xs text-stone-400 hidden lg:inline">
            • Auto-syncing live every 10s
          </span>
        </div>

        {/* Live Metrics Counters */}
        <div className="flex items-center gap-3 text-xs">
          <div className="hidden md:flex items-center gap-4 bg-stone-900 px-3 py-1.5 rounded-xl border border-stone-800">
            <span className="text-stone-400">
              Surplus: <strong className="text-emerald-400">{radarData?.metrics?.total_portions_available ?? 0} portions</strong>
            </span>
            <span className="text-stone-400">
              Active Couriers: <strong className="text-sky-400">{radarData?.metrics?.active_couriers_in_transit ?? 0} moving</strong>
            </span>
            <span className="text-stone-400">
              NGO Hubs: <strong className="text-amber-400">{radarData?.metrics?.verified_ngos_active ?? 0} verified</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => fetchRadar(false)}
            className="p-2 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl transition-colors"
            title="Refresh Radar Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Body: Map Canvas & Collapsible Control Sidebar */}
      <div className="flex-1 relative flex overflow-hidden">
        {/* Left Floating Sidebar */}
        <div
          className={`absolute top-0 bottom-0 left-0 z-30 transition-all duration-300 ease-in-out flex ${
            sidebarOpen ? 'w-80 sm:w-96' : 'w-0'
          }`}
        >
          <div className="w-full h-full bg-stone-900/95 backdrop-blur-xl border-r border-stone-800 flex flex-col shadow-2xl overflow-hidden">
            {/* Tab switch */}
            <div className="p-3 bg-stone-950/80 border-b border-stone-800 flex gap-2">
              <button
                onClick={() => setActiveTab('donations')}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'donations'
                    ? 'bg-[#1B4332] text-white shadow-sm'
                    : 'text-stone-400 hover:text-white bg-stone-800/50'
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                Surplus Stream ({radarData?.active_donations?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('couriers')}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'couriers'
                    ? 'bg-sky-700 text-white shadow-sm'
                    : 'text-stone-400 hover:text-white bg-stone-800/50'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                Live Couriers ({radarData?.active_couriers?.length || 0})
              </button>
            </div>

            {/* List Body */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {activeTab === 'donations' ? (
                radarData?.active_donations && radarData.active_donations.length > 0 ? (
                  radarData.active_donations.map((d: any) => (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelectedEntity(d);
                        setMapCenter([d.latitude, d.longitude]);
                      }}
                      className="p-3.5 rounded-2xl bg-stone-800/80 hover:bg-stone-800 border border-stone-700/60 transition-all cursor-pointer space-y-2 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700/40">
                            {d.category.replace(/_/g, ' ')}
                          </span>
                          <h4 className="font-bold text-xs text-white mt-1 group-hover:text-emerald-400 transition-colors">
                            {d.title}
                          </h4>
                          <p className="text-[11px] text-stone-400 mt-0.5">{d.donor_name}</p>
                        </div>
                        <span className="text-xs font-extrabold text-emerald-400 font-heading">
                          {d.remaining_quantity} {d.unit}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-stone-700/50 flex items-center justify-between text-[11px] text-stone-400">
                        <span className="flex items-center gap-1 text-amber-400 font-bold">
                          <Clock className="w-3 h-3" />
                          {formatCountdown(d.seconds_remaining)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRouteModalDonation(d);
                          }}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 transition-colors"
                        >
                          <Navigation className="w-3 h-3" /> Route
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-stone-500 text-xs">
                    No active listings in current radar window.
                  </div>
                )
              ) : (
                radarData?.active_couriers && radarData.active_couriers.length > 0 ? (
                  radarData.active_couriers.map((c: any) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedEntity(c);
                        setMapCenter([c.current_lat, c.current_lng]);
                      }}
                      className="p-3.5 rounded-2xl bg-stone-800/80 hover:bg-stone-800 border border-sky-800/40 transition-all cursor-pointer space-y-2 group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-900/60 text-sky-300 border border-sky-700/40 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                          {c.vehicle_type}
                        </span>
                        <span className="text-[11px] font-bold text-sky-400">
                          ETA ~{c.eta_minutes}m
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-xs text-white group-hover:text-sky-300 transition-colors">
                          {c.driver_name}
                        </h4>
                        <p className="text-[11px] text-stone-300 mt-0.5 font-medium">
                          Cargo: {c.cargo}
                        </p>
                      </div>

                      {/* Transit Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-stone-400">
                          <span>{c.origin_name}</span>
                          <span>{c.destination_name}</span>
                        </div>
                        <div className="w-full bg-stone-700 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-sky-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${c.progress_percent}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-stone-700/50 flex items-center justify-between text-[10px] text-stone-400">
                        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                          <Thermometer className="w-3 h-3 text-red-400" />
                          {c.temperature_celsius}°C ({c.safety_status.replace(/_/g, ' ')})
                        </span>
                        <span className="text-sky-300 font-bold">{c.progress_percent}% En Route</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-stone-500 text-xs">
                    No active rescue dispatches currently in transit.
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Toggle Button for Left Sidebar */}
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className={`absolute top-4 z-30 p-2 bg-stone-900/90 text-white rounded-r-xl border-y border-r border-stone-700 shadow-xl transition-all ${
            sidebarOpen ? 'left-80 sm:left-96' : 'left-0'
          }`}
          title={sidebarOpen ? 'Hide stream' : 'Show stream'}
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {/* Floating Map Layer & Basemap Controls */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
          {/* Basemap Style Switcher */}
          <div className="bg-stone-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-stone-800 shadow-xl flex gap-1 text-[11px] font-bold">
            <button
              onClick={() => setMapStyle('street')}
              className={`px-2.5 py-1 rounded-xl transition-all ${
                mapStyle === 'street' ? 'bg-[#1B4332] text-white shadow' : 'text-stone-400 hover:text-white'
              }`}
            >
              🗺️ Street 3D
            </button>
            <button
              onClick={() => setMapStyle('dark')}
              className={`px-2.5 py-1 rounded-xl transition-all ${
                mapStyle === 'dark' ? 'bg-[#1B4332] text-white shadow' : 'text-stone-400 hover:text-white'
              }`}
            >
              🌙 Dark Ops
            </button>
            <button
              onClick={() => setMapStyle('satellite')}
              className={`px-2.5 py-1 rounded-xl transition-all ${
                mapStyle === 'satellite' ? 'bg-[#1B4332] text-white shadow' : 'text-stone-400 hover:text-white'
              }`}
            >
              🛰️ Satellite
            </button>
          </div>

          {/* Layer toggles */}
          <div className="bg-stone-900/90 backdrop-blur-md p-2.5 rounded-2xl border border-stone-800 shadow-xl space-y-1.5 text-xs">
            <span className="font-bold text-[10px] uppercase tracking-wider text-stone-500 block mb-1">
              Active Map Layers
            </span>
            <label className="flex items-center gap-2 text-stone-300 hover:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={showCouriers}
                onChange={(e) => setShowCouriers(e.target.checked)}
                className="rounded accent-sky-500"
              />
              <span className="flex items-center gap-1.5">
                🚗 Live Couriers
              </span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 hover:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={showDonations}
                onChange={(e) => setShowDonations(e.target.checked)}
                className="rounded accent-emerald-500"
              />
              <span className="flex items-center gap-1.5">
                🍲 Surplus Listings
              </span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 hover:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={showNGOs}
                onChange={(e) => setShowNGOs(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              <span className="flex items-center gap-1.5">
                🏢 Verified NGO Hubs
              </span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 hover:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={showHotspots}
                onChange={(e) => setShowHotspots(e.target.checked)}
                className="rounded accent-red-500"
              />
              <span className="flex items-center gap-1.5">
                🔥 Surplus Hotspots
              </span>
            </label>
          </div>

          {/* Quick GPS button */}
          <button
            type="button"
            onClick={handleAcquireGPS}
            className="p-3 bg-[#1B4332] hover:bg-[#2D6A4F] text-white rounded-2xl shadow-xl flex items-center justify-center gap-2 font-bold text-xs transition-colors"
          >
            <LocateFixed className="w-4 h-4" />
            <span className="hidden sm:inline">My Location</span>
          </button>
        </div>

        {/* Map Canvas */}
        <div className="w-full h-full relative">
          {/* Floating City Maps Style & 3D Controls */}
          <div className="absolute bottom-6 left-4 z-20 flex flex-wrap items-center gap-2">
            <div className="bg-white/90 backdrop-blur-md border border-stone-200/80 shadow-xl rounded-2xl p-1 flex items-center gap-1">
              {(['street', 'satellite', 'dark'] as CityMapStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setMapStyle(style)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                    mapStyle === style
                      ? 'bg-[#1B4332] text-white shadow-sm'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setEnable3DBuildings((v) => !v)}
              className={`px-3 py-2 rounded-2xl text-xs font-bold shadow-xl border flex items-center gap-1.5 transition-all ${
                enable3DBuildings
                  ? 'bg-[#1B4332] text-white border-[#1B4332]'
                  : 'bg-white/90 backdrop-blur-md text-stone-700 border-stone-200/80 hover:bg-stone-100'
              }`}
              title="Toggle 3D Buildings"
            >
              <Box className="w-3.5 h-3.5" />
              3D
            </button>
            <button
              type="button"
              onClick={() => setEnable3DTerrain((v) => !v)}
              className={`px-3 py-2 rounded-2xl text-xs font-bold shadow-xl border flex items-center gap-1.5 transition-all ${
                enable3DTerrain
                  ? 'bg-[#1B4332] text-white border-[#1B4332]'
                  : 'bg-white/90 backdrop-blur-md text-stone-700 border-stone-200/80 hover:bg-stone-100'
              }`}
              title="Toggle 3D Terrain"
            >
              <Mountain className="w-3.5 h-3.5" />
              Terrain
            </button>
          </div>

          <CityMap
            center={mapCenter}
            zoom={zoomLevel}
            mapStyle={mapStyle}
            enable3DBuildings={enable3DBuildings}
            enable3DTerrain={enable3DTerrain}
            circles={
              showHotspots && radarData?.hotspots
                ? radarData.hotspots.map((h: any, idx: number): CityMapCircle => ({
                    id: `hotspot-${idx}`,
                    lat: h.lat,
                    lng: h.lng,
                    radiusMeters: 1200,
                    color: '#EF4444',
                    fillOpacity: 0.14,
                  }))
                : []
            }
            routes={
              showCouriers && radarData?.active_couriers
                ? radarData.active_couriers.map((c: any): CityMapRoute => ({
                    id: `courier-route-${c.id}`,
                    coordinates: [c.origin_coords, [c.current_lat, c.current_lng], c.destination_coords],
                    color: c.mode === 'motorcycle' ? '#7C3AED' : '#0284C7',
                    width: 4,
                  }))
                : []
            }
            markers={[
              ...(userLocation
                ? [
                    {
                      id: 'user-gps',
                      lat: userLocation.lat,
                      lng: userLocation.lng,
                      html: userBeaconHtml,
                      popupHtml: '<div style="padding:4px;font-size:12px;"><strong>📍 Your Live GPS Point</strong></div>',
                    } as CityMapMarker,
                  ]
                : []),
              ...(showCouriers && radarData?.active_couriers
                ? radarData.active_couriers.map((c: any): CityMapMarker => ({
                    id: `courier-${c.id}`,
                    lat: c.current_lat,
                    lng: c.current_lng,
                    html: c.mode === 'motorcycle' ? vehicleBikeHtml : vehicleVanHtml,
                    popupHtml: `<div style="padding:6px;font-size:12px;max-width:240px;">
                      <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                        <span style="background:#e0f2fe;color:#0c4a6e;padding:2px 8px;border-radius:999px;font-weight:700;font-size:10px;">${c.vehicle_type}</span>
                        <span style="color:#0369a1;font-weight:700;">ETA: ${c.eta_minutes} min</span>
                      </div>
                      <strong style="font-size:13px;">${c.driver_name}</strong>
                      <div style="color:#57534e;font-size:11px;margin-top:2px;">Cargo: ${c.cargo}</div>
                      <div style="margin-top:6px;padding:6px;background:#fafaf9;border-radius:8px;font-size:11px;">
                        <div>From: <strong>${c.origin_name}</strong></div>
                        <div>To: <strong>${c.destination_name}</strong></div>
                      </div>
                    </div>`,
                  }))
                : []),
              ...(showNGOs && radarData?.ngo_hubs
                ? radarData.ngo_hubs.map((org: any): CityMapMarker => ({
                    id: `ngo-${org.id}`,
                    lat: org.latitude,
                    lng: org.longitude,
                    html: ngoMarkerHtml,
                    popupHtml: `<div style="padding:4px;font-size:12px;max-width:240px;">
                      <span style="background:#d1fae5;color:#1B4332;padding:2px 8px;border-radius:999px;font-weight:700;font-size:10px;">Verified NGO Hub</span>
                      <div style="font-weight:700;font-size:13px;margin-top:4px;">${org.name}</div>
                      <div style="color:#78716c;font-size:11px;">${org.address}, ${org.city}</div>
                    </div>`,
                  }))
                : []),
              ...(showDonations && radarData?.active_donations
                ? radarData.active_donations.map((d: any): CityMapMarker => {
                    const isUrgent = d.seconds_remaining < 7200;
                    return {
                      id: `donation-${d.id}`,
                      lat: d.latitude,
                      lng: d.longitude,
                      html: createDonationHtml(d.category, isUrgent),
                      onClick: () => setSelectedEntity(d),
                      popupHtml: `<div style="padding:6px;font-size:12px;max-width:240px;">
                        <span style="background:#d1fae5;color:#065f46;padding:2px 8px;border-radius:999px;font-weight:700;font-size:10px;text-transform:uppercase;">${d.category.replace(/_/g, ' ')}</span>
                        <div style="font-weight:700;font-size:13px;margin-top:4px;">${d.title}</div>
                        <div style="color:#57534e;font-size:11px;">${d.donor_name}</div>
                        <div style="margin-top:6px;font-size:11px;font-weight:700;color:#065f46;">${d.remaining_quantity} ${d.unit} available</div>
                      </div>`,
                    };
                  })
                : []),
            ]}
            className="w-full h-full"
          />
        </div>
      </div>

      {/* Rescue Route Modal when triggered from live map */}
      {routeModalDonation && (
        <RescueRouteModal
          isOpen={!!routeModalDonation}
          onClose={() => setRouteModalDonation(null)}
          donation={routeModalDonation}
          initialOrigin={userLocation ? { lat: userLocation.lat, lng: userLocation.lng, label: 'Your Current GPS Position' } : undefined}
        />
      )}
    </div>
  );
};
