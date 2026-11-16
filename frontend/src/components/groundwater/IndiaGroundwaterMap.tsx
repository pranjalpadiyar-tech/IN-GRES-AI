import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
  Search,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../services/api';

interface Station {
  id: string;
  station_code: string;
  station_name: string;
  state: string;
  district: string;
  city?: string;
  area?: string;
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

export interface LocationSuggestion {
  location_code: string;
  location_name: string;
  location_name_local?: string;
  location_type: string;
  state_name?: string;
  district_name?: string;
  subdistrict_name?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  disambiguation?: string;
}

type MapProvider = 'maptiler' | 'carto' | 'mapbox' | 'google' | 'osm';
type MapTheme = 'streets' | 'dark' | 'satellite' | 'terrain';

interface ProviderConfig {
  name: string;
  requiresKey: boolean;
  keyUrl?: string;
  keyPlaceholder?: string;
  supportedThemes: MapTheme[];
  defaultStyleUrl?: string;
}

const PROVIDERS: Record<MapProvider, ProviderConfig> = {
  maptiler: {
    name: 'MapTiler Cloud (streets-v4)',
    requiresKey: true,
    keyUrl: 'https://cloud.maptiler.com/account/keys/',
    keyPlaceholder: 'Enter MapTiler API Key (e.g., 5mZaL8...)',
    supportedThemes: ['streets', 'dark', 'satellite', 'terrain'],
    defaultStyleUrl: 'https://api.maptiler.com/maps/streets-v4/style.json',
  },
  carto: {
    name: 'CartoDB Basemap (Free, No Key)',
    requiresKey: false,
    supportedThemes: ['streets', 'dark'],
  },
  mapbox: {
    name: 'Mapbox Vector Tiles',
    requiresKey: true,
    keyUrl: 'https://account.mapbox.com/access-tokens/',
    keyPlaceholder: 'pk.eyJ1Ijo...',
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

interface MapErrorInfo {
  type: string;
  title: string;
  message: string;
}

const DEFAULT_MAP_STATIONS: Station[] = [
  { id: '1', station_code: 'DL01', station_name: 'Connaught Place Aquifer Observation', state: 'Delhi', district: 'New Delhi', city: 'New Delhi', area: 'Connaught Place', latitude: 28.6315, longitude: 77.2167, pre_monsoon_mbgl: 18.4, post_monsoon_mbgl: 17.2, fluctuation_mbgl: 1.2, stage_of_extraction_pct: 119.5, category: 'OVER-EXPLOITED', basin: 'Yamuna Sub-basin', year: 2024 },
  { id: '2', station_code: 'RJ01', station_name: 'Jaipur Central Hydrogeology Point', state: 'Rajasthan', district: 'Jaipur', city: 'Jaipur', area: 'Amer Road', latitude: 26.9124, longitude: 75.7873, pre_monsoon_mbgl: 34.2, post_monsoon_mbgl: 33.1, fluctuation_mbgl: 1.1, stage_of_extraction_pct: 151.2, category: 'OVER-EXPLOITED', basin: 'Banas Basin', year: 2024 },
  { id: '3', station_code: 'MP01', station_name: 'Indore Malwa Plateau Station', state: 'Madhya Pradesh', district: 'Indore', city: 'Indore', area: 'Vijay Nagar', latitude: 22.7533, longitude: 75.8937, pre_monsoon_mbgl: 22.5, post_monsoon_mbgl: 20.1, fluctuation_mbgl: 2.4, stage_of_extraction_pct: 94.6, category: 'CRITICAL', basin: 'Chambal Basin', year: 2024 },
  { id: '4', station_code: 'PB01', station_name: 'Ludhiana Central Agro-Piezometer', state: 'Punjab', district: 'Ludhiana', city: 'Ludhiana', area: 'PAU Campus', latitude: 30.9010, longitude: 75.8573, pre_monsoon_mbgl: 26.8, post_monsoon_mbgl: 25.9, fluctuation_mbgl: 0.9, stage_of_extraction_pct: 164.8, category: 'OVER-EXPLOITED', basin: 'Satluj Basin', year: 2024 },
  { id: '5', station_code: 'KA01', station_name: 'Bengaluru Bellandur Catchment Station', state: 'Karnataka', district: 'Bengaluru Urban', city: 'Bengaluru', area: 'Bellandur', latitude: 12.9352, longitude: 77.6744, pre_monsoon_mbgl: 29.4, post_monsoon_mbgl: 27.6, fluctuation_mbgl: 1.8, stage_of_extraction_pct: 141.0, category: 'OVER-EXPLOITED', basin: 'Cauvery Basin', year: 2024 },
  { id: '6', station_code: 'MH01', station_name: 'Pune Deccan Basalt Monitoring Well', state: 'Maharashtra', district: 'Pune', city: 'Pune', area: 'Shivajinagar', latitude: 18.5314, longitude: 73.8446, pre_monsoon_mbgl: 9.8, post_monsoon_mbgl: 7.2, fluctuation_mbgl: 2.6, stage_of_extraction_pct: 73.4, category: 'SEMI-CRITICAL', basin: 'Bhima Basin', year: 2024 },
  { id: '7', station_code: 'UP01', station_name: 'Lucknow Gomti Alluvium Station', state: 'Uttar Pradesh', district: 'Lucknow', city: 'Lucknow', area: 'Hazratganj', latitude: 26.8467, longitude: 80.9462, pre_monsoon_mbgl: 14.2, post_monsoon_mbgl: 12.8, fluctuation_mbgl: 1.4, stage_of_extraction_pct: 82.5, category: 'SEMI-CRITICAL', basin: 'Ganga Basin', year: 2024 },
  { id: '8', station_code: 'TN01', station_name: 'Chennai Adyar Basin Piezometer', state: 'Tamil Nadu', district: 'Chennai', city: 'Chennai', area: 'Guindy', latitude: 13.0067, longitude: 80.2026, pre_monsoon_mbgl: 6.8, post_monsoon_mbgl: 4.9, fluctuation_mbgl: 1.9, stage_of_extraction_pct: 68.2, category: 'SAFE', basin: 'Coastal Basin', year: 2024 },
  { id: '9', station_code: 'WB01', station_name: 'Kolkata Deltaic Observation Well', state: 'West Bengal', district: 'Kolkata', city: 'Kolkata', area: 'Alipore', latitude: 22.5354, longitude: 88.3308, pre_monsoon_mbgl: 5.6, post_monsoon_mbgl: 4.1, fluctuation_mbgl: 1.5, stage_of_extraction_pct: 54.3, category: 'SAFE', basin: 'Lower Ganga Basin', year: 2024 }
];

export const IndiaGroundwaterMap: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const currentTileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [areaSearch, setAreaSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [activeStation, setActiveStation] = useState<Station | null>(null);

  // Master Geographical Database States
  const [officialStates, setOfficialStates] = useState<{ state_name: string; district_count: number }[]>([]);
  const [officialDistricts, setOfficialDistricts] = useState<{ district_name: string }[]>([]);
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [activeLocationFilter, setActiveLocationFilter] = useState<LocationSuggestion | null>(null);

  // Official user-configured map API key
  const CONFIGURED_MAP_KEY = 'sk-nry-DwcwgPydrM2bnXJdrQagm18yJsm-VTJsFwO6Jpt1Hd0';

  // Read environment keys
  const envMapTilerKey = (import.meta.env.VITE_MAPTILER_API_KEY as string) || CONFIGURED_MAP_KEY;
  const envMapApiKey = (import.meta.env.VITE_MAP_API_KEY as string) || CONFIGURED_MAP_KEY;
  const envMapboxToken = (import.meta.env.VITE_MAPBOX_TOKEN as string) || '';
  const envMapProvider = (import.meta.env.VITE_MAP_PROVIDER as MapProvider) || 'maptiler';

  // Map Provider & API Key State (loaded from env or localStorage)
  const savedProvider = localStorage.getItem('ingres_map_provider') as MapProvider | null;
  const rawSavedKey = localStorage.getItem('ingres_map_api_key');
  const savedKey = (rawSavedKey && rawSavedKey.trim()) ? rawSavedKey.trim() : '';

  const defaultApiKey =
    savedKey ||
    envMapTilerKey ||
    envMapApiKey ||
    CONFIGURED_MAP_KEY;

  const defaultProvider: MapProvider = savedProvider || envMapProvider || 'maptiler';

  const defaultTheme = (localStorage.getItem('ingres_map_theme') as MapTheme) || 'dark';

  const [provider, setProvider] = useState<MapProvider>(defaultProvider);
  const [apiKey, setApiKey] = useState<string>(defaultApiKey);
  const [theme, setTheme] = useState<MapTheme>(defaultTheme);
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [showKeyText, setShowKeyText] = useState<boolean>(false);
  const [inputKey, setInputKey] = useState<string>(defaultApiKey);
  const [keySavedMessage, setKeySavedMessage] = useState<boolean>(false);
  const [mapError, setMapError] = useState<MapErrorInfo | null>(null);
  const [dismissBanner, setDismissBanner] = useState<boolean>(false);

  // Helper to build tile layer based on provider, theme, and API key
  const createTileLayer = (
    prov: MapProvider,
    th: MapTheme,
    key: string,
    onError?: () => void,
    onSuccess?: () => void
  ): L.TileLayer => {
    switch (prov) {
      case 'maptiler': {
        const token = key.trim();
        let styleId = 'streets-v4';
        if (th === 'dark') styleId = 'basic-v2-dark';
        else if (th === 'satellite') styleId = 'hybrid';
        else if (th === 'terrain') styleId = 'topo-v2';
        else if (th === 'streets') styleId = 'streets-v4';

        if (token) {
          const layer = L.tileLayer(
            `https://api.maptiler.com/maps/${styleId}/256/{z}/{x}/{y}.png?key=${token}`,
            {
              attribution:
                '&copy; <a href="https://www.maptiler.com/" target="_blank" rel="noopener noreferrer">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
              maxZoom: 20,
              crossOrigin: true,
            }
          );

          layer.on('tileerror', () => {
            if (onError) onError();
          });
          layer.on('load', () => {
            if (onSuccess) onSuccess();
          });

          return layer;
        }
        break;
      }
      case 'mapbox': {
        const token = key.trim();
        let styleId = 'streets-v12';
        if (th === 'dark') styleId = 'dark-v11';
        else if (th === 'satellite') styleId = 'satellite-streets-v12';
        else if (th === 'terrain') styleId = 'outdoors-v12';

        if (token) {
          const layer = L.tileLayer(
            `https://api.mapbox.com/styles/v1/mapbox/${styleId}/tiles/{z}/{x}/{y}?access_token=${token}`,
            {
              attribution: '&copy; <a href="https://www.mapbox.com/">Mapbox</a> &copy; OpenStreetMap',
              tileSize: 512,
              zoomOffset: -1,
              maxZoom: 22,
            }
          );
          layer.on('tileerror', () => {
            if (onError) onError();
          });
          layer.on('load', () => {
            if (onSuccess) onSuccess();
          });
          return layer;
        }
        break;
      }
      case 'google': {
        const token = key.trim();
        let lyrs = 'm'; // streets
        if (th === 'satellite') lyrs = 'y';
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

    // Fallback if provider required a key that wasn't supplied
    return L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO &copy; OpenStreetMap',
      subdomains: 'abcd',
      maxZoom: 19,
    });
  };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // React 18 StrictMode Guard: cleanup existing map or lingering DOM state
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
    if ((mapContainerRef.current as any)._leaflet_id) {
      delete (mapContainerRef.current as any)._leaflet_id;
    }

    // Center on India (lat: 22.5937, lng: 78.9629, zoom: 5)
    const map = L.map(mapContainerRef.current, {
      center: [22.5937, 78.9629],
      zoom: 5,
      minZoom: 4,
      maxZoom: 18,
    });

    const handleTileError = () => {
      if (provider === 'maptiler') {
        setMapError({
          type: 'maptiler_error',
          title: 'MapTiler Basemap Auto-Protection',
          message:
            'MapTiler tiles were blocked by network or domain restrictions. Automatically loaded the CartoDB Voyager basemap so your map remains active and clear.',
        });
        if (mapInstanceRef.current && currentTileLayerRef.current) {
          try {
            mapInstanceRef.current.removeLayer(currentTileLayerRef.current);
            const fallbackLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
              attribution: '&copy; OpenStreetMap &copy; CARTO',
              subdomains: 'abcd',
              maxZoom: 19,
            });
            fallbackLayer.addTo(mapInstanceRef.current);
            currentTileLayerRef.current = fallbackLayer;
          } catch (e) {
            console.error('Tile fallback error', e);
          }
        }
      }
    };

    const handleTileSuccess = () => {
      setMapError(null);
    };

    // Check if MapTiler selected without key
    if (provider === 'maptiler' && !apiKey.trim()) {
      setMapError({
        type: 'missing_key',
        title: 'MapTiler API Key Not Configured',
        message:
          'MapTiler Cloud is selected, but no API key was provided. Showing free fallback basemap. Add VITE_MAPTILER_API_KEY in frontend/.env or click Configure Key.',
      });
    }

    const initialTileLayer = createTileLayer(
      provider,
      theme,
      apiKey,
      handleTileError,
      handleTileSuccess
    );
    initialTileLayer.addTo(map);
    currentTileLayerRef.current = initialTileLayer;

    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;
    mapInstanceRef.current = map;

    // Invalidate map size after container settles in flex layout
    setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 250);

    fetchStations();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      if (mapContainerRef.current && (mapContainerRef.current as any)._leaflet_id) {
        delete (mapContainerRef.current as any)._leaflet_id;
      }
    };
  }, []);

  // Update Tile Layer when Provider, Theme, or API Key changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (currentTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(currentTileLayerRef.current);
    }

    const handleTileError = () => {
      if (provider === 'maptiler') {
        setMapError({
          type: 'maptiler_error',
          title: 'MapTiler Basemap Auto-Protection',
          message:
            'MapTiler tiles were blocked by network or domain restrictions. Automatically loaded the CartoDB Voyager basemap so your map remains active and clear.',
        });
        if (mapInstanceRef.current && currentTileLayerRef.current) {
          try {
            mapInstanceRef.current.removeLayer(currentTileLayerRef.current);
            const fallbackLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
              attribution: '&copy; OpenStreetMap &copy; CARTO',
              subdomains: 'abcd',
              maxZoom: 19,
            });
            fallbackLayer.addTo(mapInstanceRef.current);
            currentTileLayerRef.current = fallbackLayer;
          } catch (e) {
            console.error('Tile fallback error', e);
          }
        }
      }
    };

    const handleTileSuccess = () => {
      setMapError(null);
    };

    if (provider === 'maptiler' && !apiKey.trim()) {
      setMapError({
        type: 'missing_key',
        title: 'MapTiler API Key Not Configured',
        message:
          'MapTiler Cloud is selected, but no API key was provided. Showing free fallback basemap. Add VITE_MAPTILER_API_KEY in frontend/.env or click Configure Key.',
      });
    } else if (mapError?.type === 'missing_key' && apiKey.trim()) {
      setMapError(null);
    }

    const newTileLayer = createTileLayer(
      provider,
      theme,
      apiKey,
      handleTileError,
      handleTileSuccess
    );
    newTileLayer.addTo(mapInstanceRef.current);
    currentTileLayerRef.current = newTileLayer;
  }, [provider, theme, apiKey]);

  const fetchStations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/groundwater/map');
      if (res.data?.stations && res.data.stations.length > 0) {
        setStations(res.data.stations);
      } else {
        setStations(DEFAULT_MAP_STATIONS);
      }
    } catch (e) {
      console.error('Error fetching map stations', e);
      setStations(DEFAULT_MAP_STATIONS);
    } finally {
      setLoading(false);
    }
  };

  // Fetch official States from Master Geographical Database
  useEffect(() => {
    api.get('/locations/states')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setOfficialStates(res.data);
        }
      })
      .catch((err) => {
        console.warn('Could not load official states list', err);
      });
  }, []);

  // Fetch official Districts whenever a State is selected
  useEffect(() => {
    if (selectedState && selectedState !== 'All') {
      api.get(`/locations/districts?state_name=${encodeURIComponent(selectedState)}`)
        .then((res) => {
          if (Array.isArray(res.data)) {
            setOfficialDistricts(res.data);
          }
        })
        .catch(() => {
          setOfficialDistricts([]);
        });
    } else {
      setOfficialDistricts([]);
    }
  }, [selectedState]);

  // Debounced search autocomplete for locations
  useEffect(() => {
    const q = areaSearch.trim();
    if (!q || q.length < 2) {
      setLocationSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(() => {
      api.get(`/locations/search?q=${encodeURIComponent(q)}&limit=8`)
        .then((res) => {
          if (res.data?.results) {
            setLocationSuggestions(res.data.results);
            setShowSuggestions(true);
          }
        })
        .catch(() => {});
    }, 250);

    return () => clearTimeout(timer);
  }, [areaSearch]);

  const handleSelectSuggestion = (loc: LocationSuggestion) => {
    setActiveLocationFilter(loc);
    setShowSuggestions(false);
    setAreaSearch(loc.location_name);
    if (loc.state_name) {
      setSelectedState(loc.state_name);
    }
    if (loc.district_name) {
      setSelectedCity(loc.district_name);
    }
    if (loc.latitude && loc.longitude && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([loc.latitude, loc.longitude], 11, { duration: 1.5 });
    }
  };

  const handleClearLocationFilter = () => {
    setActiveLocationFilter(null);
    setAreaSearch('');
    setSelectedState('All');
    setSelectedCity('All');
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([22.5937, 78.9629], 5, { duration: 1.2 });
    }
  };

  // Filter logic
  const filtered = stations.filter((s) => {
    // Coordinate validity guard: discard stations with missing or non-numeric lat/lng
    const lat = Number(s.latitude);
    const lng = Number(s.longitude);
    if (s.latitude == null || s.longitude == null || isNaN(lat) || isNaN(lng)) {
      return false;
    }

    const matchState =
      selectedState === 'All' || s.state.toLowerCase() === selectedState.toLowerCase();
    const cityVal = s.city || s.district;
    const matchCity =
      selectedCity === 'All' || cityVal.toLowerCase() === selectedCity.toLowerCase();
    const matchCategory = selectedCategory === 'All' || s.category === selectedCategory;
    const matchArea =
      !areaSearch.trim() ||
      (s.area || '').toLowerCase().includes(areaSearch.toLowerCase()) ||
      s.station_name.toLowerCase().includes(areaSearch.toLowerCase()) ||
      cityVal.toLowerCase().includes(areaSearch.toLowerCase());
    return matchState && matchCity && matchCategory && matchArea;
  });

  // Update markers on map
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    const getCategoryColor = (cat: string) => {
      switch (cat) {
        case 'SAFE':
          return '#36C9BD';
        case 'SEMI_CRITICAL':
          return '#E7B66B';
        case 'CRITICAL':
          return '#F2994A';
        case 'OVER_EXPLOITED':
          return '#EF7777';
        case 'SALINE':
          return '#A855F7';
        default:
          return '#36C9BD';
      }
    };

    filtered.forEach((st) => {
      try {
        const lat = Number(st.latitude);
        const lng = Number(st.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        const color = getCategoryColor(st.category);
        const marker = L.circleMarker([lat, lng], {
          radius: 8,
          fillColor: color,
          color: '#FFFFFF',
          weight: 1.5,
          opacity: 0.9,
          fillOpacity: 0.85,
        });

        const cityName = st.city || st.district;
        const areaName = st.area || st.station_name;

        marker.bindTooltip(
          `<div style="font-family: Inter, sans-serif; font-size: 11px; line-height: 1.4; color: #F4F1E8;">
            <strong style="color: #F4F1E8;">${areaName}</strong><br/>
            <span style="color: #A7B6B8;">${cityName}, ${st.state}</span><br/>
            <span style="color: ${color}; font-weight: 600;">${st.category}</span> (${st.stage_of_extraction_pct}%)
          </div>`,
          { direction: 'top', offset: [0, -6] }
        );

        marker.on('click', () => {
          setActiveStation(st);
        });

        marker.addTo(markersLayerRef.current!);
      } catch (err) {
        console.warn('Skipping marker with invalid coordinate:', st, err);
      }
    });

    // If filtered to a specific single city or small group, auto pan
    if (selectedCity !== 'All' && filtered.length > 0) {
      try {
        const firstLat = Number(filtered[0].latitude);
        const firstLng = Number(filtered[0].longitude);
        if (!isNaN(firstLat) && !isNaN(firstLng)) {
          mapInstanceRef.current.flyTo([firstLat, firstLng], 10, {
            duration: 1.2,
          });
        }
      } catch (e) {}
    } else if (selectedState !== 'All' && filtered.length > 0) {
      try {
        const firstLat = Number(filtered[0].latitude);
        const firstLng = Number(filtered[0].longitude);
        if (!isNaN(firstLat) && !isNaN(firstLng)) {
          mapInstanceRef.current.flyTo([firstLat, firstLng], 7, {
            duration: 1.2,
          });
        }
      } catch (e) {}
    }
  }, [filtered, selectedState, selectedCity, selectedCategory]);

  const handleSaveApiKey = () => {
    const cleanKey = inputKey.trim();
    setApiKey(cleanKey);
    localStorage.setItem('ingres_map_api_key', cleanKey);
    localStorage.setItem('ingres_map_provider', provider);
    localStorage.setItem('ingres_map_theme', theme);

    if (cleanKey) {
      setMapError(null);
    }

    setKeySavedMessage(true);
    setTimeout(() => setKeySavedMessage(false), 2500);
  };

  const handleClearApiKey = () => {
    setInputKey('');
    setApiKey('');
    localStorage.removeItem('ingres_map_api_key');
    setProvider('carto');
    localStorage.setItem('ingres_map_provider', 'carto');
    setMapError(null);
  };

  const uniqueStates = Array.from(new Set(stations.map((s) => s.state))).sort();

  // Dynamic city list based on selected state
  const availableCities = Array.from(
    new Set(
      stations
        .filter(
          (s) =>
            selectedState === 'All' || s.state.toLowerCase() === selectedState.toLowerCase()
        )
        .map((s) => s.city || s.district)
    )
  ).sort();

  const currentProviderConfig = PROVIDERS[provider];

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] flex flex-col md:flex-row bg-[#080909] overflow-hidden animate-fade-in text-[#e0e0d7]">
      {/* Top Filter Overlay */}
      <div className="absolute top-3 left-3 right-3 sm:left-6 sm:right-auto z-[1000] flex flex-wrap items-center gap-2 bg-[#0c0d0d]/85 backdrop-blur-xl p-1.5 rounded-2xl sm:rounded-full border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)] max-w-full">
        {/* State Selector */}
        <select
          value={selectedState}
          onChange={(e) => {
            setSelectedState(e.target.value);
            setSelectedCity('All');
            if (activeLocationFilter) setActiveLocationFilter(null);
          }}
          className="px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] hover:border-white/20 text-[#e0e0d7] text-xs focus:outline-none focus:border-[#65d8e8]/60"
        >
          <option value="All" className="bg-[#111312] text-[#e0e0d7]">
            All States & UTs ({officialStates.length > 0 ? officialStates.length : uniqueStates.length})
          </option>
          {(officialStates.length > 0 ? officialStates.map(s => s.state_name) : uniqueStates).map((st) => (
            <option key={st} value={st} className="bg-[#111312] text-[#e0e0d7]">
              {st}
            </option>
          ))}
        </select>

        {/* District / City Selector */}
        <select
          value={selectedCity}
          onChange={(e) => {
            setSelectedCity(e.target.value);
            if (activeLocationFilter) setActiveLocationFilter(null);
          }}
          className="px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] hover:border-white/20 text-[#e0e0d7] text-xs focus:outline-none focus:border-[#65d8e8]/60"
        >
          <option value="All" className="bg-[#111312] text-[#e0e0d7]">
            {officialDistricts.length > 0 ? `Districts (${officialDistricts.length})` : `All Cities (${availableCities.length})`}
          </option>
          {(officialDistricts.length > 0 ? officialDistricts.map(d => d.district_name) : availableCities).map((item) => (
            <option key={item} value={item} className="bg-[#111312] text-[#e0e0d7]">
              {item}
            </option>
          ))}
        </select>

        {/* Category Selector */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] hover:border-white/20 text-[#e0e0d7] text-xs focus:outline-none focus:border-[#65d8e8]/60"
        >
          <option value="All" className="bg-[#111312] text-[#e0e0d7]">
            All Categories
          </option>
          <option value="SAFE" className="bg-[#111312] text-[#e0e0d7]">
            Safe (&lt;70%)
          </option>
          <option value="SEMI_CRITICAL" className="bg-[#111312] text-[#e0e0d7]">
            Semi-Critical (70-90%)
          </option>
          <option value="CRITICAL" className="bg-[#111312] text-[#e0e0d7]">
            Critical (90-100%)
          </option>
          <option value="OVER_EXPLOITED" className="bg-[#111312] text-[#e0e0d7]">
            Over-Exploited (&gt;100%)
          </option>
          <option value="SALINE" className="bg-[#111312] text-[#e0e0d7]">
            Saline Affected
          </option>
        </select>

        {/* Area / Location Search with Autocomplete Dropdown */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#616162] absolute left-3 top-2" />
          <input
            type="text"
            placeholder="Search city, tehsil, village, pin..."
            value={areaSearch}
            onChange={(e) => {
              setAreaSearch(e.target.value);
              if (activeLocationFilter) setActiveLocationFilter(null);
            }}
            onFocus={() => {
              if (locationSuggestions.length > 0) setShowSuggestions(true);
            }}
            className="pl-8 pr-7 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] hover:border-white/20 text-[#e0e0d7] text-xs placeholder:text-[#616162] focus:outline-none focus:border-[#65d8e8]/60 w-44 sm:w-56"
          />
          {areaSearch && (
            <button
              onClick={handleClearLocationFilter}
              className="absolute right-2 top-2 text-[#888] hover:text-white"
              title="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {/* Autocomplete Suggestions Menu */}
          {showSuggestions && locationSuggestions.length > 0 && (
            <div className="absolute top-9 left-0 w-72 sm:w-80 bg-[#0e1010]/95 backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.8)] z-[2000] space-y-1 max-h-72 overflow-y-auto">
              <div className="px-2.5 py-1 text-[10px] uppercase font-mono tracking-wider text-[#65d8e8] font-semibold border-b border-white/[0.06] flex items-center justify-between">
                <span>Master Geography (1.1M+)</span>
                <span className="text-[#888]">{locationSuggestions.length} matches</span>
              </div>
              {locationSuggestions.map((loc) => (
                <button
                  key={loc.location_code}
                  type="button"
                  onClick={() => handleSelectSuggestion(loc)}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/[0.06] transition-colors flex items-start gap-2 group"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#65d8e8] shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-white truncate">{loc.location_name}</span>
                      <span className="text-[9px] uppercase px-1.5 py-0.2 rounded-full bg-white/[0.06] text-[#65d8e8] border border-white/[0.05] shrink-0">
                        {loc.location_type}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#8e908f] truncate">
                      {loc.disambiguation || `${loc.district_name || ''}, ${loc.state_name || ''}`}
                      {loc.pincode ? ` • ${loc.pincode}` : ''}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Total Count Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.06] text-xs font-mono">
          <span className="font-bold text-[#65d8e8]">{filtered.length}</span>
          <span className="text-[11px] text-[#9b9b9b]">stations</span>
        </div>

        {/* Active API Key Display Pill */}
        <div
          onClick={() => {
            setInputKey(apiKey || defaultApiKey);
            setShowKeyModal(true);
          }}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-ocean-surface/90 border border-ocean-border text-xs font-mono shadow-subtle cursor-pointer hover:border-ocean-aqua/60 transition-colors"
          title="Click to view or edit Map API Key"
        >
          <span className={`w-2 h-2 rounded-full ${apiKey ? 'bg-emerald-400' : 'bg-amber-400'} animate-pulse`} />
          <span className="text-ink-secondary text-[11px]">Map Key:</span>
          <span className="text-ocean-aqua font-semibold text-[11px]">
            {apiKey ? `${apiKey.slice(0, 8)}...${apiKey.slice(-4)}` : 'None'}
          </span>
        </div>

        {/* Basemap Settings Button */}
        <button
          type="button"
          onClick={() => {
            setInputKey(apiKey || defaultApiKey);
            setShowKeyModal(true);
          }}
          className={`btn-tactile-secondary px-3 py-1.5 rounded-full text-xs font-medium gap-1.5 ${
            provider === 'maptiler' && !apiKey
              ? '!border-amber-500/50 !bg-amber-500/10 !text-amber-300 animate-pulse'
              : ''
          }`}
          title="Basemap & MapTiler Key Configuration"
        >
          <Settings className="w-3.5 h-3.5 text-[#65d8e8]" />
          <span className="hidden sm:inline">
            {provider === 'maptiler' ? 'MapTiler' : provider.toUpperCase()}
          </span>
          {provider === 'maptiler' && apiKey && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          )}
          {provider === 'maptiler' && !apiKey && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          )}
        </button>
      </div>

      {/* Map Error / Configuration Notification Banner */}
      {mapError && !dismissBanner && (
        <div className="absolute top-20 left-3 right-3 sm:left-6 sm:right-auto z-[1000] max-w-xl bg-ocean-surface/95 border border-amber-500/40 p-3.5 rounded-2xl shadow-floating backdrop-blur-md animate-fade-in flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-semibold text-xs text-amber-300">{mapError.title}</h4>
              <p className="text-[11px] text-ink-secondary leading-relaxed font-sans">
                {mapError.message}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setShowKeyModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-ocean-aqua text-ocean-bg font-semibold text-[11px] hover:bg-ocean-aqua/90 transition-all shadow-subtle"
                >
                  Configure Key
                </button>
                {provider !== 'carto' && (
                  <button
                    onClick={() => {
                      setProvider('carto');
                      localStorage.setItem('ingres_map_provider', 'carto');
                      setMapError(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-ocean-card border border-ocean-border hover:bg-ocean-elevated text-[11px] text-ink-primary transition-colors"
                  >
                    Switch to Free CartoDB
                  </button>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={() => setDismissBanner(true)}
            className="text-ink-muted hover:text-ink-primary p-1"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Administrative Hierarchy Breadcrumb */}
      {activeLocationFilter && (
        <div className="absolute top-16 left-3 sm:left-6 z-[1000] flex items-center gap-2 bg-[#0c0d0d]/90 backdrop-blur-xl px-3.5 py-1.5 rounded-full border border-[#65d8e8]/30 shadow-[0_4px_20px_rgba(0,0,0,0.6)] animate-fade-in text-xs font-sans">
          <Compass className="w-3.5 h-3.5 text-[#65d8e8]" />
          <span className="text-[#888]">Hierarchy:</span>
          <span className="text-[#aaa]">India</span>
          <span className="text-[#555]">&gt;</span>
          <span className="text-[#aaa]">{activeLocationFilter.state_name}</span>
          {activeLocationFilter.district_name && (
            <>
              <span className="text-[#555]">&gt;</span>
              <span className="text-[#aaa]">{activeLocationFilter.district_name}</span>
            </>
          )}
          <span className="text-[#555]">&gt;</span>
          <span className="font-semibold text-[#65d8e8]">{activeLocationFilter.location_name}</span>
          <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#65d8e8]/10 text-[#65d8e8] border border-[#65d8e8]/20">
            {activeLocationFilter.location_type}
          </span>
          <button
            onClick={handleClearLocationFilter}
            className="ml-1 text-[#888] hover:text-white p-0.5"
            title="Reset to nationwide view"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Map Canvas */}
      <div className="relative flex-1 w-full h-full">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Legend Overlay */}
        <div className="absolute bottom-6 left-6 z-[1000] bg-ocean-surface/92 backdrop-blur-md p-3 rounded-2xl border border-ocean-border shadow-card max-w-xs text-xs space-y-1.5 font-sans">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ocean-aqua font-semibold block mb-1">
            GEC-2015 Classification
          </span>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#36C9BD] shrink-0" />
            <span className="text-ink-primary">Safe (&lt;=70% Draft)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#E7B66B] shrink-0" />
            <span className="text-ink-primary">Semi-Critical (70-90%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#F2994A] shrink-0" />
            <span className="text-ink-primary">Critical (90-100%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#EF7777] shrink-0" />
            <span className="text-ink-primary">Over-Exploited (&gt;100%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#A855F7] shrink-0" />
            <span className="text-ink-primary">Saline Affected</span>
          </div>
        </div>
      </div>

      {/* Station Detail Drawer */}
      {activeStation && (
        <div className="w-full md:w-80 lg:w-96 bg-ocean-surface/95 border-t md:border-t-0 md:border-l border-ocean-border p-5 flex flex-col justify-between overflow-y-auto max-h-96 md:max-h-full z-[1000] shadow-floating backdrop-blur-xl animate-fade-in font-sans">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-[10px] text-ocean-aqua uppercase tracking-wider">
                  CGWB Hydrogeology Station
                </span>
                <h3 className="font-display font-bold text-base text-ink-primary mt-0.5">
                  {activeStation.area || activeStation.station_name}
                </h3>
              </div>
              <button
                onClick={() => setActiveStation(null)}
                className="text-ink-muted hover:text-ink-primary p-1"
                aria-label="Close station panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">Station Code:</span>
                <span className="font-mono text-ink-primary font-semibold">
                  {activeStation.station_code}
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">City / District:</span>
                <span className="text-ink-primary font-medium">
                  {activeStation.city || activeStation.district}
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">State / UT:</span>
                <span className="text-ink-primary font-medium">{activeStation.state}</span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">River Basin:</span>
                <span className="text-ink-primary">{activeStation.basin}</span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">Category:</span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded text-[10px] font-mono ${
                    activeStation.category === 'SAFE'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : activeStation.category === 'OVER_EXPLOITED'
                      ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                      : activeStation.category === 'SALINE'
                      ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  {activeStation.category}
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">Extraction Stage:</span>
                <span
                  className={`font-mono font-bold ${
                    activeStation.stage_of_extraction_pct > 100
                      ? 'text-status-error'
                      : activeStation.stage_of_extraction_pct > 70
                      ? 'text-status-warning'
                      : 'text-status-success'
                  }`}
                >
                  {activeStation.stage_of_extraction_pct}%
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">Pre-Monsoon Depth:</span>
                <span className="font-mono text-ocean-aqua font-semibold">
                  {activeStation.pre_monsoon_mbgl} mbgl
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">Post-Monsoon Depth:</span>
                <span className="font-mono text-ink-primary font-semibold">
                  {activeStation.post_monsoon_mbgl} mbgl
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">Recharge Fluctuation:</span>
                <span className="font-mono text-status-success font-semibold">
                  +{activeStation.fluctuation_mbgl} m
                </span>
              </div>
              <div className="flex justify-between border-b border-ocean-border/60 pb-1.5">
                <span className="text-ink-secondary">GPS Coordinates:</span>
                <span className="font-mono text-ink-muted text-[11px]">
                  {activeStation.latitude.toFixed(4)}°N, {activeStation.longitude.toFixed(4)}°E
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-ocean-border">
            <a
              href={`/chat?query=Explain%20groundwater%20situation%20in%20${encodeURIComponent(
                activeStation.city || activeStation.district
              )}%20${encodeURIComponent(activeStation.state)}`}
              className="btn-tactile-aqua w-full py-2.5 px-3 rounded-full text-xs font-semibold"
            >
              <span>Ask AI About This Station</span>
              <Compass className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Basemap & API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <div className="bg-ocean-surface border border-ocean-border rounded-2xl max-w-md w-full p-6 shadow-floating space-y-4 animate-fade-in font-sans">
            <div className="flex items-center justify-between border-b border-ocean-border pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-ocean-card border border-ocean-aqua/30 text-ocean-aqua shadow-aqua">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-ink-primary">
                    GIS Basemap & MapTiler Key
                  </h3>
                  <p className="text-[11px] text-ink-secondary">
                    Configure MapTiler Cloud (streets-v4) or alternative providers
                  </p>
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
              <label className="text-xs font-semibold text-ink-secondary">Select Map Provider</label>
              <select
                value={provider}
                onChange={(e) => {
                  const newProv = e.target.value as MapProvider;
                  setProvider(newProv);
                  if (!PROVIDERS[newProv].supportedThemes.includes(theme)) {
                    setTheme(PROVIDERS[newProv].supportedThemes[0]);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-ocean-card border border-ocean-border text-xs text-ink-primary focus:outline-none focus:border-ocean-aqua/60"
              >
                <option value="maptiler" className="bg-ocean-surface text-ink-primary">
                  MapTiler Cloud (streets-v4, Requires API Key)
                </option>
                <option value="carto" className="bg-ocean-surface text-ink-primary">
                  CartoDB Basemap (Free, No Key)
                </option>
                <option value="mapbox" className="bg-ocean-surface text-ink-primary">
                  Mapbox Vector Tiles (Requires Token)
                </option>
                <option value="google" className="bg-ocean-surface text-ink-primary">
                  Google Maps Platform (Requires Key)
                </option>
                <option value="osm" className="bg-ocean-surface text-ink-primary">
                  OpenStreetMap (Standard Free)
                </option>
              </select>
            </div>

            {/* Theme Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink-secondary">Map Visual Theme</label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS[provider].supportedThemes.map((th) => (
                  <button
                    key={th}
                    onClick={() => setTheme(th)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border text-left capitalize transition-colors flex items-center justify-between ${
                      theme === th
                        ? 'border-ocean-aqua bg-ocean-aqua/10 text-ocean-aqua font-semibold shadow-aqua'
                        : 'border-ocean-border bg-ocean-card text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <span>
                      {th === 'dark'
                        ? 'Dark Matter'
                        : th === 'satellite'
                        ? 'Satellite Hybrid'
                        : th === 'terrain'
                        ? 'Terrain / Topo'
                        : 'Streets (v4)'}
                    </span>
                    {theme === th && <Check className="w-3.5 h-3.5 text-ocean-aqua" />}
                  </button>
                ))}
              </div>
            </div>

            {/* API Key Input Section */}
            {currentProviderConfig.requiresKey ? (
              <div className="space-y-2 pt-2 border-t border-ocean-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink-secondary flex items-center gap-1.5">
                    <span>{provider.toUpperCase()} API Key</span>
                    <span className="text-[10px] text-ocean-aqua font-mono">*required</span>
                  </label>
                  {currentProviderConfig.keyUrl && (
                    <a
                      href={currentProviderConfig.keyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-ocean-aqua hover:underline flex items-center gap-1"
                    >
                      <span>Get Free Key</span>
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
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-ocean-card border border-ocean-border text-xs text-ink-primary font-mono focus:outline-none focus:border-ocean-aqua/60 placeholder:text-ink-muted"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyText(!showKeyText)}
                    className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink-primary"
                  >
                    {showKeyText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-ocean-card/60 border border-ocean-border text-[11px] text-ink-secondary space-y-1">
                  <p>
                    <strong className="text-ink-primary">Persistent storage:</strong> Set <code className="text-ocean-aqua font-mono">VITE_MAPTILER_API_KEY</code> in <code className="text-ink-primary font-mono">frontend/.env</code>.
                  </p>
                  <p className="text-ink-muted">
                    Keys entered here are applied immediately to your active browser session.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-ocean-card/60 border border-ocean-border text-xs text-ink-secondary flex items-start gap-2">
                <Info className="w-4 h-4 text-ocean-aqua shrink-0 mt-0.5" />
                <span>
                  {provider === 'carto'
                    ? 'CartoDB Voyager basemap is free and pre-configured for clear hydrogeology analysis without requiring an API key.'
                    : 'OpenStreetMap standard basemap is free and public.'}
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-ocean-border">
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
                  className="px-5 py-2 rounded-xl bg-ocean-aqua text-ocean-bg text-xs font-semibold flex items-center gap-1.5 transition hover:bg-ocean-aqua/90 shadow-subtle"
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

export default IndiaGroundwaterMap;
