import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Filter,
  Layers,
  Info,
  MapPin,
  Check,
  ExternalLink,
  Compass,
  Search,
  X,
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

type MapTheme = 'streets' | 'dark' | 'satellite' | 'terrain';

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
  const currentTileLayerRef = useRef<L.Layer | null>(null);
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

  // Basemap Theme Management (100% key-free, high-performance ESRI GIS basemaps)
  const defaultTheme = (localStorage.getItem('ingres_map_theme') as MapTheme) || 'dark';
  const [theme, setTheme] = useState<MapTheme>(defaultTheme);

  const handleThemeChange = (newTheme: MapTheme) => {
    setTheme(newTheme);
    try {
      localStorage.setItem('ingres_map_theme', newTheme);
    } catch (e) {}
  };

  // Helper to build high-performance tile layer based on theme (zero watermark, zero API key requirement)
  // Powered completely by open ESRI ArcGIS World services without CartoDB or MapTiler key restrictions
  const createTileLayer = (th: MapTheme): L.Layer => {
    // 1) True Satellite Imagery (ESRI World Imagery - Free, high-res aerial view)
    if (th === 'satellite') {
      return L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution:
            '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
          maxZoom: 18,
          crossOrigin: true,
        }
      );
    }

    // 2) Detailed Streets (ESRI World Street Map - Free, crisp vector-like street map)
    if (th === 'streets') {
      return L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution:
            'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, TomTom',
          maxZoom: 18,
          crossOrigin: true,
        }
      );
    }

    // 3) Terrain / Topography (ESRI World Topo Map)
    if (th === 'terrain') {
      return L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution:
            'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, TomTom, Intermap, iPC, USGS, FAO, NPS, NRCAN',
          maxZoom: 18,
          crossOrigin: true,
        }
      );
    }

    // 4) Default Obsidian Dark Canvas (ESRI World Dark Gray Base + Reference Labels)
    const darkBase = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution:
          '&copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS User Community',
        maxZoom: 16,
        crossOrigin: true,
      }
    );
    const darkRef = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
        crossOrigin: true,
      }
    );
    return L.layerGroup([darkBase, darkRef]);
  };

  // Initialize Leaflet Map
  useEffect(() => {
    // Purge any stale legacy keys or provider overrides from browser storage
    try {
      localStorage.removeItem('ingres_map_provider');
      localStorage.removeItem('ingres_map_api_key');
    } catch (e) {}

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

    const initialTileLayer = createTileLayer(theme);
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

  // Update Tile Layer when Theme changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (currentTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(currentTileLayerRef.current);
    }

    const newLayer = createTileLayer(theme);
    newLayer.addTo(mapInstanceRef.current);
    currentTileLayerRef.current = newLayer;
  }, [theme]);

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

        {/* Basemap Style Switcher */}
        <div className="flex items-center gap-1 p-0.5 rounded-full bg-white/[0.03] border border-white/[0.08] text-xs">
          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all ${
              theme === 'dark'
                ? 'bg-[#65d8e8]/20 text-[#65d8e8] border border-[#65d8e8]/40 shadow-sm'
                : 'text-[#8e908f] hover:text-[#e0e0d7]'
            }`}
          >
            Dark
          </button>
          <button
            type="button"
            onClick={() => handleThemeChange('streets')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all ${
              theme === 'streets'
                ? 'bg-[#65d8e8]/20 text-[#65d8e8] border border-[#65d8e8]/40 shadow-sm'
                : 'text-[#8e908f] hover:text-[#e0e0d7]'
            }`}
          >
            Streets
          </button>
          <button
            type="button"
            onClick={() => handleThemeChange('satellite')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all ${
              theme === 'satellite'
                ? 'bg-[#65d8e8]/20 text-[#65d8e8] border border-[#65d8e8]/40 shadow-sm'
                : 'text-[#8e908f] hover:text-[#e0e0d7]'
            }`}
          >
            Satellite
          </button>
        </div>
      </div>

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
    </div>
  );
};

export default IndiaGroundwaterMap;
