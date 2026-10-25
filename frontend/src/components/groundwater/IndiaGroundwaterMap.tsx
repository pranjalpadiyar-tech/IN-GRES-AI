import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Filter, Layers, Info, MapPin } from 'lucide-react';
import { api } from '../../services/api';

interface Station {
  id: string;
  station_code: string;
  station_name: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  pre_monsoon_mbgl: number;
  post_monsoon_mbgl: number;
  fluctuation_mbgl: number;
  stage_of_extraction_pct: number;
  category: string;
  basin: string;
  year: number;
}

export const IndiaGroundwaterMap: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(true);
  const [activeStation, setActiveStation] = useState<Station | null>(null);

  useEffect(() => {
    // Initialize Leaflet Map
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Center on India (lat: 22.5937, lng: 78.9629, zoom: 5)
    const map = L.map(mapContainerRef.current, {
      center: [22.5937, 78.9629],
      zoom: 5,
      minZoom: 4,
      maxZoom: 12,
    });

    // Dark Tile Layer (CartoDB Dark Matter)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;
    mapInstanceRef.current = map;

    fetchStations();

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const fetchStations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/groundwater/map');
      setStations(res.data.stations || []);
    } catch (e) {
      console.error('Error fetching map stations', e);
    } finally {
      setLoading(false);
    }
  };

  // Update markers when filters change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    const filtered = stations.filter((s) => {
      const matchState = selectedState === 'All' || s.state.toLowerCase() === selectedState.toLowerCase();
      const matchCategory = selectedCategory === 'All' || s.category === selectedCategory;
      return matchState && matchCategory;
    });

    const getCategoryColor = (cat: string) => {
      switch (cat) {
        case 'SAFE':
          return '#69C99A';
        case 'SEMI_CRITICAL':
          return '#E7B66B';
        case 'CRITICAL':
          return '#F2994A';
        case 'OVER_EXPLOITED':
          return '#EF7777';
        default:
          return '#65D8E8';
      }
    };

    filtered.forEach((st) => {
      const color = getCategoryColor(st.category);
      const marker = L.circleMarker([st.latitude, st.longitude], {
        radius: 8,
        fillColor: color,
        color: '#FFFFFF',
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.85,
      });

      marker.bindTooltip(
        `<div style="font-family: Inter, sans-serif; font-size: 11px;">
          <strong>${st.station_name}</strong><br/>
          <span style="color: ${color}">${st.category}</span> (${st.stage_of_extraction_pct}%)
        </div>`,
        { direction: 'top', offset: [0, -6] }
      );

      marker.on('click', () => {
        setActiveStation(st);
      });

      marker.addTo(markersLayerRef.current!);
    });
  }, [stations, selectedState, selectedCategory]);

  const uniqueStates = Array.from(new Set(stations.map((s) => s.state))).sort();

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] flex flex-col md:flex-row bg-background overflow-hidden animate-fade-in">
      {/* Map Filter Control Overlay */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 bg-surface/90 backdrop-blur-md border border-surface-border p-2.5 rounded-2xl shadow-xl max-w-sm sm:max-w-md">
        <div className="flex items-center gap-1.5 text-xs text-ink-muted pl-1">
          <Filter className="w-3.5 h-3.5 text-water" />
          <span className="font-semibold text-ink-primary">Filters:</span>
        </div>

        <select
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="px-2 py-1 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none"
        >
          <option value="All">All States ({stations.length} stations)</option>
          {uniqueStates.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-2 py-1 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none"
        >
          <option value="All">All Categories</option>
          <option value="SAFE">Safe (under 70%)</option>
          <option value="SEMI_CRITICAL">Semi-Critical (70-90%)</option>
          <option value="CRITICAL">Critical (90-100%)</option>
          <option value="OVER_EXPLOITED">Over-Exploited (over 100%)</option>
        </select>
      </div>

      {/* Map Canvas */}
      <div ref={mapContainerRef} className="flex-1 w-full h-full z-10" />

      {/* Selected Station Detail Sidebar / Card */}
      {activeStation && (
        <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-surface-border bg-surface p-5 z-20 overflow-y-auto shrink-0 shadow-2xl animate-fade-in">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-water shrink-0" />
              <h3 className="font-bold text-sm text-ink-primary leading-tight">
                {activeStation.station_name}
              </h3>
            </div>
            <button
              onClick={() => setActiveStation(null)}
              className="text-xs text-ink-muted hover:text-ink-primary p-1"
            >
              ✕
            </button>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">Station Code:</span>
              <span className="font-mono text-ink-primary">{activeStation.station_code}</span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">State & District:</span>
              <span className="text-ink-primary font-medium">
                {activeStation.district}, {activeStation.state}
              </span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">River Basin:</span>
              <span className="text-ink-primary">{activeStation.basin}</span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">Category:</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                  activeStation.category === 'SAFE'
                    ? 'bg-status-success/15 text-status-success'
                    : activeStation.category === 'OVER_EXPLOITED'
                    ? 'bg-status-error/15 text-status-error'
                    : 'bg-status-warning/15 text-status-warning'
                }`}
              >
                {activeStation.category}
              </span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">Extraction Stage:</span>
              <span className="font-bold text-ink-primary">
                {activeStation.stage_of_extraction_pct}%
              </span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">Pre-Monsoon Depth:</span>
              <span className="font-mono text-water font-semibold">
                {activeStation.pre_monsoon_mbgl} mbgl
              </span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">Post-Monsoon Depth:</span>
              <span className="font-mono text-ink-primary font-semibold">
                {activeStation.post_monsoon_mbgl} mbgl
              </span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">Water Level Recharge Rise:</span>
              <span className="font-mono text-status-success font-semibold">
                +{activeStation.fluctuation_mbgl} m
              </span>
            </div>
            <div className="flex justify-between border-b border-surface-border pb-1.5">
              <span className="text-ink-muted">GPS Coordinates:</span>
              <span className="font-mono text-ink-muted text-[11px]">
                {activeStation.latitude.toFixed(4)}°N, {activeStation.longitude.toFixed(4)}°E
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
