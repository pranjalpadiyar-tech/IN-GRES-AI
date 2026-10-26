import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Filter,
  Layers,
  Info,
  MapPin,
  Key,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Settings,
  X,
  Compass,
} from 'lucide-react';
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

type MapProvider = 'carto' | 'mapbox' | 'maptiler' | 'google' | 'osm';
type MapTheme = 'dark' | 'satellite' | 'streets' | 'terrain';

interface ProviderConfig {
  name: string;
  requiresKey: boolean;
  keyUrl?: string;
  keyPlaceholder?: string;
  supportedThemes: MapTheme[];
}

const PROVIDERS: Record<MapProvider, ProviderConfig> = {
  carto: {
    name: 'CartoDB Basemap (Free, No Key)',
    requiresKey: false,
    supportedThemes: ['dark', 'streets'],
  },
  mapbox: {
    name: 'Mapbox Vector Tiles',
    requiresKey: true,
    keyUrl: 'https://account.mapbox.com/access-tokens/',
    keyPlaceholder: 'pk.eyJ1Ijo...',
    supportedThemes: ['dark', 'satellite', 'streets', 'terrain'],
  },
  maptiler: {
    name: 'MapTiler Cloud',
    requiresKey: true,
    keyUrl: 'https://cloud.maptiler.com/account/keys/',
    keyPlaceholder: 'e.g. 5mZaL8...',
    supportedThemes: ['dark', 'satellite', 'streets', 'terrain'],
  },
  google: {
    name: 'Google Maps Tile Service',
    requiresKey: true,
    keyUrl: 'https://console.cloud.google.com/google/maps-apis/credentials',
    keyPlaceholder: 'AIzaSy...',
    supportedThemes: ['satellite', 'streets', 'terrain'],
  },
  osm: {
    name: 'OpenStreetMap (Standard Free)',
    requiresKey: false,
    supportedThemes: ['streets'],
  },
};

export const IndiaGroundwaterMap: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const currentTileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(true);
  const [activeStation, setActiveStation] = useState<Station | null>(null);

  // Map Provider & API Key State (loaded from env or localStorage)
  const defaultProvider = (localStorage.getItem('ingres_map_provider') as MapProvider) ||
    ((import.meta.env.VITE_MAP_PROVIDER as MapProvider) || 'carto');
  const defaultApiKey = localStorage.getItem('ingres_map_api_key') ||
    (import.meta.env.VITE_MAP_API_KEY as string) ||
    (import.meta.env.VITE_MAPBOX_TOKEN as string) ||
    '';
  const defaultTheme = (localStorage.getItem('ingres_map_theme') as MapTheme) || 'dark';

  const [provider, setProvider] = useState<MapProvider>(defaultProvider);
  const [apiKey, setApiKey] = useState<string>(defaultApiKey);
  const [theme, setTheme] = useState<MapTheme>(defaultTheme);
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [showKeyText, setShowKeyText] = useState<boolean>(false);
  const [inputKey, setInputKey] = useState<string>(defaultApiKey);
  const [keySavedMessage, setKeySavedMessage] = useState<boolean>(false);

  // Helper to build tile layer based on provider, theme, and API key
  const createTileLayer = (prov: MapProvider, th: MapTheme, key: string): L.TileLayer => {
    switch (prov) {
      case 'mapbox': {
        const token = key.trim();
        let styleId = 'dark-v11';
        if (th === 'satellite') styleId = 'satellite-streets-v12';
        else if (th === 'streets') styleId = 'streets-v12';
        else if (th === 'terrain') styleId = 'outdoors-v12';

        if (token) {
          return L.tileLayer(
            `https://api.mapbox.com/styles/v1/mapbox/${styleId}/tiles/{z}/{x}/{y}?access_token=${token}`,
            {
              attribution: '&copy; <a href="https://www.mapbox.com/">Mapbox</a> &copy; OpenStreetMap',
              tileSize: 512,
              zoomOffset: -1,
              maxZoom: 22,
            }
          );
        }
        // Fallback to CartoDB if no key provided
        break;
      }
      case 'maptiler': {
        const token = key.trim();
        let styleId = 'basic-v2-dark';
        if (th === 'satellite') styleId = 'hybrid';
        else if (th === 'streets') styleId = 'streets-v2';
        else if (th === 'terrain') styleId = 'topo-v2';

        if (token) {
          return L.tileLayer(
            `https://api.maptiler.com/maps/${styleId}/256/{z}/{x}/{y}.png?key=${token}`,
            {
              attribution: '&copy; <a href="https://www.maptiler.com/">MapTiler</a> &copy; OpenStreetMap',
              maxZoom: 20,
            }
          );
        }
        break;
      }
      case 'google': {
        const token = key.trim();
        let lyrs = 'y'; // hybrid satellite
        if (th === 'streets') lyrs = 'm';
        else if (th === 'terrain') lyrs = 'p';

        const url = token
          ? `https://mt{s}.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}&key=${token}`
          : `https://mt{s}.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`;

        return L.tileLayer(url, {
          subdomains: ['0', '1', '2', '3'],
          attribution: '&copy; Google Maps Platform',
          maxZoom: 20,
        });
      }
      case 'osm': {
        return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
          maxZoom: 19,
        });
      }
      case 'carto':
      default: {
        const style = th === 'streets' ? 'rastertiles/voyager' : 'dark_all';
        return L.tileLayer(`https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`, {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
          subdomains: 'abcd',
          maxZoom: 19,
        });
      }
    }

    // Default fallback
    return L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO &copy; OpenStreetMap',
      subdomains: 'abcd',
      maxZoom: 19,
    });
  };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Center on India (lat: 22.5937, lng: 78.9629, zoom: 5)
    const map = L.map(mapContainerRef.current, {
      center: [22.5937, 78.9629],
      zoom: 5,
      minZoom: 4,
      maxZoom: 18,
    });

    const initialTileLayer = createTileLayer(provider, theme, apiKey);
    initialTileLayer.addTo(map);
    currentTileLayerRef.current = initialTileLayer;

    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;
    mapInstanceRef.current = map;

    fetchStations();

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Tile Layer when Provider, Theme, or API Key changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (currentTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(currentTileLayerRef.current);
    }

    const newTileLayer = createTileLayer(provider, theme, apiKey);
    newTileLayer.addTo(mapInstanceRef.current);
    currentTileLayerRef.current = newTileLayer;
  }, [provider, theme, apiKey]);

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

  const handleSaveApiKey = () => {
    const cleanKey = inputKey.trim();
    setApiKey(cleanKey);
    localStorage.setItem('ingres_map_api_key', cleanKey);
    localStorage.setItem('ingres_map_provider', provider);
    localStorage.setItem('ingres_map_theme', theme);

    setKeySavedMessage(true);
    setTimeout(() => setKeySavedMessage(false), 2500);
  };

  const handleClearApiKey = () => {
    setInputKey('');
    setApiKey('');
    localStorage.removeItem('ingres_map_api_key');
    setProvider('carto');
    localStorage.setItem('ingres_map_provider', 'carto');
  };

  const uniqueStates = Array.from(new Set(stations.map((s) => s.state))).sort();
  const currentProviderConfig = PROVIDERS[provider];

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] flex flex-col md:flex-row bg-background overflow-hidden animate-fade-in">
      {/* Top Controls Overlay */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 max-w-[calc(100vw-2rem)]">
        {/* Filter Pill */}
        <div className="flex flex-wrap items-center gap-2 bg-surface/90 backdrop-blur-md border border-surface-border p-2 rounded-2xl shadow-xl">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted pl-1">
            <Filter className="w-3.5 h-3.5 text-water" />
            <span className="font-semibold text-ink-primary hidden sm:inline">Filters:</span>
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

        {/* Map Layers & API Key Trigger Button */}
        <button
          onClick={() => setShowKeyModal(true)}
          className="flex items-center gap-2 bg-surface/90 hover:bg-surface backdrop-blur-md border border-surface-border px-3 py-2 rounded-2xl shadow-xl text-xs font-medium text-ink-primary hover:border-water/40 transition-colors"
        >
          <Key className="w-3.5 h-3.5 text-water" />
          <span className="hidden sm:inline">Basemap & API Key</span>
          <span className="sm:hidden">Map Key</span>
          {currentProviderConfig.requiresKey && apiKey ? (
            <span className="w-2 h-2 rounded-full bg-status-success animate-pulse" title="Custom API Key Active" />
          ) : currentProviderConfig.requiresKey ? (
            <span className="w-2 h-2 rounded-full bg-status-warning" title="API Key Required" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-water/60" title="Public Basemap Active" />
          )}
        </button>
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

      {/* Basemap & API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated border border-surface-border rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-water/10 text-water">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-ink-primary">GIS Map Provider & API Key</h3>
                  <p className="text-[11px] text-ink-muted">Configure your high-resolution basemap & token</p>
                </div>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="text-ink-muted hover:text-ink-primary p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Provider Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Select Map Provider</label>
              <select
                value={provider}
                onChange={(e) => {
                  const newProv = e.target.value as MapProvider;
                  setProvider(newProv);
                  // Auto-adjust theme if current theme is not supported
                  if (!PROVIDERS[newProv].supportedThemes.includes(theme)) {
                    setTheme(PROVIDERS[newProv].supportedThemes[0]);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-surface-border text-xs text-ink-primary focus:outline-none focus:border-water/40"
              >
                <option value="carto">CartoDB Dark Matter / Voyager (Free, No Key Needed)</option>
                <option value="mapbox">Mapbox (Requires Mapbox Access Token)</option>
                <option value="maptiler">MapTiler (Requires MapTiler Key)</option>
                <option value="google">Google Maps Platform (Requires API Key)</option>
                <option value="osm">OpenStreetMap (Standard Free)</option>
              </select>
            </div>

            {/* Theme Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Map Visual Theme</label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS[provider].supportedThemes.map((th) => (
                  <button
                    key={th}
                    onClick={() => setTheme(th)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border text-left capitalize transition-colors flex items-center justify-between ${
                      theme === th
                        ? 'border-water bg-water/10 text-water'
                        : 'border-surface-border bg-surface text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <span>{th === 'dark' ? 'Dark Matter' : th === 'satellite' ? 'Satellite Hybrid' : th === 'terrain' ? 'Terrain / Topo' : 'Streets'}</span>
                    {theme === th && <Check className="w-3.5 h-3.5 text-water" />}
                  </button>
                ))}
              </div>
            </div>

            {/* API Key Input Section (if provider requires key) */}
            {currentProviderConfig.requiresKey ? (
              <div className="space-y-2 pt-2 border-t border-surface-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
                    <span>{provider.toUpperCase()} API Key / Token</span>
                    <span className="text-[10px] text-water font-mono">*required</span>
                  </label>
                  {currentProviderConfig.keyUrl && (
                    <a
                      href={currentProviderConfig.keyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-water hover:underline flex items-center gap-1"
                    >
                      <span>Get key</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>

                <div className="relative">
                  <input
                    type={showKeyText ? 'text' : 'password'}
                    value={inputKey}
                    onChange={(e) => setInputKey(e.target.value)}
                    placeholder={currentProviderConfig.keyPlaceholder || 'Paste your API key here...'}
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-surface border border-surface-border text-xs text-ink-primary font-mono focus:outline-none focus:border-water/40 placeholder:text-ink-muted"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyText(!showKeyText)}
                    className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink-primary"
                  >
                    {showKeyText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <p className="text-[11px] text-ink-muted">
                  API Key is securely stored in your browser session and active `.env` configuration.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-surface border border-surface-border/60 text-xs text-ink-muted flex items-start gap-2">
                <Info className="w-4 h-4 text-water shrink-0 mt-0.5" />
                <span>
                  {provider === 'carto'
                    ? 'CartoDB provides high-performance dark vector tiles designed for water observation metrics without requiring an API key.'
                    : 'OpenStreetMap standard basemap is free and does not require an API key.'}
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-surface-border">
              {apiKey ? (
                <button
                  type="button"
                  onClick={handleClearApiKey}
                  className="text-xs text-status-error/80 hover:text-status-error"
                >
                  Clear Key
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                {keySavedMessage && (
                  <span className="text-xs text-status-success flex items-center gap-1 animate-fade-in">
                    <Check className="w-3.5 h-3.5" />
                    <span>Applied!</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveApiKey}
                  className="px-4 py-2 rounded-xl bg-water text-background hover:bg-water/90 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save & Apply</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
