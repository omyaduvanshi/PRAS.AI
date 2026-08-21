import React, { useState, useEffect, useRef } from 'react';
import {
  Navigation,
  Search,
  CloudRain,
  Sun,
  Moon,
  AlertTriangle,
  RefreshCw,
  Zap,
  Info,
  Locate,
  Radio,
  CheckCircle2,
  Sparkles,
  Send,
  MessageSquare,
  Play,
  Square,
  BarChart2,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Eye,
  Wind,
  MapPin,
  X,
  Thermometer,
  Droplets,
  Gauge,
  Activity,
  CloudFog,
  CloudLightning,
  CloudSun,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AccidentRecord, HazardReport, RiskConfig, RouteScenario, WeatherData } from '../types/pras';
import { DEMO_ROUTE_SCENARIOS } from '../data/demoData';
import {
  evaluateCustomRouteRisk,
  getRiskBadgeColor,
  getRiskLevelFromScore,
  generateForecastTimeline,
  RiskLevel,
} from '../utils/riskEngine';
import {
  fetchLiveWeather,
  geocodePlace,
  reverseGeocode,
  searchLocationsNominatim,
  askGeminiExplain,
} from '../services/apiService';
import { LeafletMap } from './LeafletMap';

interface PredictionRouteProps {
  hazards: HazardReport[];
  accidents: AccidentRecord[];
  riskConfig: RiskConfig;
  onNavigateToReport: () => void;
  locationState?: {
    locationName: string;
    selectedCoords: [number, number];
    locationSource: 'GPS' | 'Search' | 'Map Click' | 'Default';
  };
  onLocationChange?: (coords: [number, number], name: string, source: 'Search' | 'GPS' | 'Map Click') => void;
}

export const PredictionRoute: React.FC<PredictionRouteProps> = ({
  hazards,
  accidents,
  riskConfig,
  onNavigateToReport,
  locationState,
  onLocationChange,
}) => {
  // Location State (Defaults to India - New Delhi)
  const [locationName, setLocationName] = useState(locationState?.locationName || 'Connaught Place, New Delhi, India');
  const [selectedCoords, setSelectedCoords] = useState<[number, number]>(locationState?.selectedCoords || [28.6139, 77.2090]);
  const [locationSource, setLocationSource] = useState<'GPS' | 'Search' | 'Map Click' | 'Preset' | 'Default'>(
    locationState?.locationSource || 'Preset'
  );

  useEffect(() => {
    if (locationState) {
      setLocationName(locationState.locationName);
      setSelectedCoords(locationState.selectedCoords);
      setLocationSource(locationState.locationSource);
      if (locationState.locationSource === 'GPS') {
        setSelectedScenario(null);
      }
    }
  }, [locationState]);
  
  // Geolocation & Live Tracking
  const [isLiveGpsActive, setIsLiveGpsActive] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Manual Search & Autocomplete
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<Array<{ name: string; full_name: string; coords: [number, number] }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Route Scenario
  const [selectedScenario, setSelectedScenario] = useState<RouteScenario | null>(DEMO_ROUTE_SCENARIOS[0]);
  const [useAlternativeRoute, setUseAlternativeRoute] = useState(false);

  // Context & Simulation Modifiers
  const [weatherCondition, setWeatherCondition] = useState<WeatherData['condition']>('Light Rain');
  const [trafficLevel, setTrafficLevel] = useState<'Low' | 'Medium' | 'High' | 'Congested'>('High');
  const [isNightTime, setIsNightTime] = useState(false);
  
  // Weather Integration State
  const [liveWeather, setLiveWeather] = useState<WeatherData | null>(null);
  const [weatherStatus, setWeatherStatus] = useState<'LIVE' | 'FALLBACK' | 'LOADING'>('LOADING');

  // Simulation Mode State
  const [isSimulationActive, setIsSimulationActive] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);
  const simulationIntervalRef = useRef<any>(null);

  // Gemini Assistant State
  const [isGeminiOpen, setIsGeminiOpen] = useState(false);
  const [geminiPrompt, setGeminiPrompt] = useState('');
  const [geminiResponse, setGeminiResponse] = useState<string | null>(null);
  const [isGeminiThinking, setIsGeminiThinking] = useState(false);

  // Computed Risk Evaluation
  const activeGeometry = useAlternativeRoute && selectedScenario?.alternative_route
    ? selectedScenario.alternative_route.geometry
    : selectedScenario
    ? selectedScenario.geometry
    : [
        [selectedCoords[0] - 0.004, selectedCoords[1] - 0.004],
        selectedCoords,
        [selectedCoords[0] + 0.004, selectedCoords[1] + 0.004],
      ];

  const evaluatedResult = evaluateCustomRouteRisk(
    activeGeometry,
    accidents,
    hazards,
    riskConfig,
    weatherCondition,
    trafficLevel,
    isNightTime
  );

  const riskLevel4: RiskLevel = getRiskLevelFromScore(evaluatedResult.risk_score);
  const badgeStyle = getRiskBadgeColor(riskLevel4);

  // 24-48h Forecast Data
  const forecastTimeline = generateForecastTimeline(
    evaluatedResult.risk_score,
    weatherCondition,
    trafficLevel,
    isNightTime
  );

  // Nearby Historical Accident Context
  const nearbyAccidents = accidents.filter((acc) => {
    const latDiff = Math.abs(acc.latitude - selectedCoords[0]);
    const lngDiff = Math.abs(acc.longitude - selectedCoords[1]);
    return latDiff < 0.02 && lngDiff < 0.02; // ~2km
  });

  const severeAccidentCount = nearbyAccidents.filter(
    (a) => a.severity === 'Fatal' || a.severity === 'Severe'
  ).length;

  // Initial Weather Fetch for default coordinates
  useEffect(() => {
    loadLiveWeatherForCoords(selectedCoords[0], selectedCoords[1]);
  }, [selectedCoords]);

  const loadLiveWeatherForCoords = async (lat: number, lng: number) => {
    setWeatherStatus('LOADING');
    try {
      const weather = await fetchLiveWeather(lat, lng);
      setLiveWeather(weather);
      setWeatherCondition(weather.condition);
      setWeatherStatus('LIVE');
    } catch (err) {
      console.warn('Weather fetch fallback:', err);
      setWeatherStatus('FALLBACK');
    }
  };

  // Handle "Use My Current Location"
  const handleUseCurrentLocation = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Browser does not support geolocation.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const coords: [number, number] = [latitude, longitude];
        setSelectedCoords(coords);
        setLocationSource('GPS');
        setSelectedScenario(null);
        setIsLocating(false);

        const name = await reverseGeocode(latitude, longitude);
        setLocationName(name);
        onLocationChange?.(coords, name, 'GPS');
        loadLiveWeatherForCoords(latitude, longitude);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Geolocation permission denied by user.');
        } else {
          setGpsError('Unable to retrieve current location.');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Toggle Live GPS Tracking Mode
  const toggleLiveGpsTracking = () => {
    setGpsError(null);
    if (isLiveGpsActive) {
      // Stop tracking
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsLiveGpsActive(false);
    } else {
      // Start tracking
      if (!navigator.geolocation) {
        setGpsError('Geolocation is not supported by your browser.');
        return;
      }

      setIsLiveGpsActive(true);
      setLocationSource('GPS');
      setSelectedScenario(null);
      watchIdRef.current = navigator.geolocation.watchPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          const coords: [number, number] = [latitude, longitude];
          setSelectedCoords(coords);
          const name = await reverseGeocode(latitude, longitude);
          setLocationName(name);
          onLocationChange?.(coords, name, 'GPS');
        },
        (err) => {
          setIsLiveGpsActive(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGpsError('Live location permission denied.');
          } else {
            setGpsError('Live tracking lost signal.');
          }
        },
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
    }
  };

  // Handle Map Click Location Selection
  const handleMapClick = async (lat: number, lng: number) => {
    const coords: [number, number] = [lat, lng];
    setSelectedCoords(coords);
    setLocationSource('Map Click');
    setSelectedScenario(null);

    const name = await reverseGeocode(lat, lng);
    setLocationName(name);
    onLocationChange?.(coords, name, 'Map Click');
    loadLiveWeatherForCoords(lat, lng);
  };

  // Handle Manual Search Input Change & Autocomplete
  const handleSearchInputChange = async (val: string) => {
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      setIsSearching(true);
      setShowSuggestions(true);
      const suggestions = await searchLocationsNominatim(val);
      setSearchSuggestions(suggestions);
      setIsSearching(false);
    } else {
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Select Search Suggestion
  const handleSelectSuggestion = (item: { name: string; full_name: string; coords: [number, number] }) => {
    setSelectedCoords(item.coords);
    const fullName = item.full_name || item.name;
    setLocationName(fullName);
    setLocationSource('Search');
    setSearchQuery('');
    setShowSuggestions(false);
    setSelectedScenario(null);
    onLocationChange?.(item.coords, fullName, 'Search');
    loadLiveWeatherForCoords(item.coords[0], item.coords[1]);
  };

  // Select Preset Scenario
  const handleSelectPreset = (sc: RouteScenario) => {
    setSelectedScenario(sc);
    setSelectedCoords(sc.origin_coords);
    setLocationName(`${sc.origin_name} → ${sc.destination_name}`);
    setLocationSource('Preset');
    setUseAlternativeRoute(false);
    loadLiveWeatherForCoords(sc.origin_coords[0], sc.origin_coords[1]);
  };

  // Live Risk Simulation Engine
  const startLiveSimulation = () => {
    setIsSimulationActive(true);
    setSimulationStep(0);

    if (simulationIntervalRef.current) clearInterval(simulationIntervalRef.current);

    const steps = [
      { weather: 'Clear Sky' as const, traffic: 'Low' as const, night: false, desc: 'Step 1: Normal Sunny Day & Low Commuter Traffic' },
      { weather: 'Light Rain' as const, traffic: 'High' as const, night: false, desc: 'Step 2: Peak Evening Commute & Rainy Road Surface' },
      { weather: 'Heavy Rain' as const, traffic: 'Congested' as const, night: true, desc: 'Step 3: Severe Downpour + High Congestion + Night' },
      { weather: 'Dense Fog' as const, traffic: 'High' as const, night: true, desc: 'Step 4: Low Visibility Fog + Hazardous Conditions' },
      { weather: 'Clear Sky' as const, traffic: 'Medium' as const, night: false, desc: 'Step 5: Road Clearing & Conditions Restoring' },
    ];

    let currentStep = 0;
    simulationIntervalRef.current = setInterval(() => {
      currentStep = (currentStep + 1) % steps.length;
      setSimulationStep(currentStep);
      setWeatherCondition(steps[currentStep].weather);
      setTrafficLevel(steps[currentStep].traffic);
      setIsNightTime(steps[currentStep].night);
    }, 3500);
  };

  const stopLiveSimulation = () => {
    setIsSimulationActive(false);
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
  };

  // Ask Gemini Assistant
  const handleAskGemini = async (promptToRun?: string) => {
    const activePrompt = promptToRun || geminiPrompt;
    if (!activePrompt.trim()) return;

    setIsGeminiThinking(true);
    setGeminiResponse(null);

    const snapshot = {
      location_name: locationName,
      coordinates: selectedCoords,
      risk_score: evaluatedResult.risk_score,
      risk_level: riskLevel4,
      weather_condition: weatherCondition,
      traffic_level: trafficLevel,
      is_night_time: isNightTime,
      live_weather: liveWeather,
      factors: evaluatedResult.factors,
      recommendations: evaluatedResult.safety_recommendations,
      nearby_accidents_count: nearbyAccidents.length,
      severe_accidents_count: severeAccidentCount,
      active_hazards_count: hazards.length,
    };

    const res = await askGeminiExplain(activePrompt, snapshot);
    setGeminiResponse(res);
    setIsGeminiThinking(false);
  };

  return (
    <div className="space-y-6 pb-16">
      
      {/* 1. TOP DATA STATUS BADGES TOOLBAR */}
      <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Location Status */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 font-semibold border border-slate-700">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            Location: <strong className="text-white">{locationSource}</strong>
          </span>

          {/* Live GPS Status */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold border transition-all ${
              isLiveGpsActive
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Live Tracking: {isLiveGpsActive ? 'ON' : 'OFF'}
          </span>

          {/* Weather Status */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 font-semibold border border-slate-700">
            <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            Weather: <strong className="text-sky-300">{weatherStatus === 'LIVE' ? 'LIVE ✓ (Open-Meteo)' : 'FALLBACK'}</strong>
          </span>

          {/* Traffic Data Status */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 font-semibold">
            Traffic: DEMO SIMULATION
          </span>

          {/* Accident Data Status */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
            Accidents: HISTORICAL DATASET
          </span>
        </div>

        {/* Model Attribution Badge */}
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Model: <strong>XGBoost ML Engine (PRAS Hybrid)</strong></span>
        </div>
      </div>

      {/* Geolocation Error Alert */}
      {gpsError && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{gpsError}</span>
          </div>
          <button onClick={() => setGpsError(null)} className="text-rose-500 font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Live Simulation Running Banner */}
      {isSimulationActive && (
        <div className="p-4 bg-amber-500/15 border-2 border-amber-500/40 rounded-2xl shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
            </span>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                LIVE DEMO RISK SIMULATION ACTIVE — NOT REAL-TIME EMERGENCY DATA
              </div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Cycling environmental variables every 3.5s to demonstrate dynamic risk calculation.
              </div>
            </div>
          </div>
          <button
            onClick={stopLiveSimulation}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-2 shrink-0 shadow"
          >
            <Square className="w-3.5 h-3.5" />
            Stop Simulation
          </button>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Controls, Search, Weather, Presets */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Location Controls Card */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Locate className="w-4 h-4 text-amber-500" />
                Location & GPS Controls
              </h3>
              <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded uppercase">
                Active: {locationSource}
              </span>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow flex items-center justify-center gap-2"
              >
                {isLocating ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
                ) : (
                  <Locate className="w-3.5 h-3.5 text-amber-400" />
                )}
                Use My Location
              </button>

              <button
                onClick={toggleLiveGpsTracking}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs transition-all border flex items-center justify-center gap-2 ${
                  isLiveGpsActive
                    ? 'bg-rose-600 text-white border-rose-500 shadow-md'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${isLiveGpsActive ? 'animate-pulse' : ''}`} />
                {isLiveGpsActive ? 'Stop Live GPS' : 'Live GPS Track'}
              </button>
            </div>

            {/* Current Active Location Bar */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Selected Location Target</div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">{locationName}</span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                Lat: {selectedCoords[0].toFixed(4)}, Lng: {selectedCoords[1].toFixed(4)}
              </div>
            </div>

            {/* Manual Location Search with Autocomplete */}
            <div className="relative">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                Search Road, City, or Landmark
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchInputChange(e.target.value)}
                  placeholder="Type location e.g. Geary Blvd, SFO, Market St..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                {isSearching && <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500 absolute right-3 top-3" />}
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && searchSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {searchSuggestions.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full text-left p-2.5 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs text-slate-800 dark:text-slate-200 transition-colors flex items-start gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">{item.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{item.full_name}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Presets */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-2">
                Or Select Hackathon Demo Corridor:
              </span>
              <div className="space-y-1.5">
                {DEMO_ROUTE_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    onClick={() => handleSelectPreset(sc)}
                    className={`w-full text-left p-2 rounded-xl border transition-all text-xs flex items-center justify-between ${
                      selectedScenario?.id === sc.id
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-slate-900 dark:text-amber-200 font-bold'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="truncate">{sc.route_name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                        {sc.distance_km} km • ~{sc.duration_mins} mins
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded ${
                        sc.risk_level === 'HIGH'
                          ? 'bg-rose-100 text-rose-800'
                          : sc.risk_level === 'MEDIUM'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {sc.risk_level}
                    </span>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Environmental Context & Real-Time Weather Updates */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CloudSun className="w-4 h-4 text-sky-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Live Meteorological Telemetry
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => loadLiveWeatherForCoords(selectedCoords[0], selectedCoords[1])}
                  disabled={weatherStatus === 'LOADING'}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors text-xs flex items-center gap-1"
                  title="Refresh Live Weather"
                >
                  <RefreshCw className={`w-3 h-3 ${weatherStatus === 'LOADING' ? 'animate-spin text-amber-500' : ''}`} />
                  <span className="text-[10px] font-bold hidden sm:inline">Sync Radar</span>
                </button>
                <span className="inline-flex items-center gap-1.5 text-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 px-2 py-0.5 rounded font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live WMO API
                </span>
              </div>
            </div>

            {/* Live Weather Metrics Summary Banner */}
            {liveWeather && (
              <div className="p-3.5 bg-gradient-to-r from-sky-50 to-indigo-50 dark:from-slate-800/80 dark:to-slate-800/40 rounded-xl border border-sky-100 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-900 shadow-sm text-sky-600 dark:text-sky-400">
                      {liveWeather.condition === 'Dense Fog' ? (
                        <CloudFog className="w-5 h-5" />
                      ) : liveWeather.condition === 'Thunderstorm' ? (
                        <CloudLightning className="w-5 h-5" />
                      ) : liveWeather.condition === 'Heavy Rain' || liveWeather.condition === 'Light Rain' ? (
                        <CloudRain className="w-5 h-5" />
                      ) : (
                        <Sun className="w-5 h-5 text-amber-500" />
                      )}
                    </div>
                    <div>
                      <div className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{liveWeather.temperature_c}°C</span>
                        {liveWeather.feels_like_c !== undefined && (
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            (Feels {liveWeather.feels_like_c}°C)
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-sky-800 dark:text-sky-300">
                        {liveWeather.condition_text || liveWeather.condition}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block font-bold">Atmosphere</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {liveWeather.aqi_label || (liveWeather.aqi_pm25 ? `AQI ${liveWeather.aqi_pm25}` : 'AQI 38 (Good)')}
                    </span>
                  </div>
                </div>

                {/* 6 High-Precision Environmental Grid Items */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-sky-100/60 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                      <CloudRain className="w-3 h-3 text-sky-500" /> Rain
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {liveWeather.precipitation_mm} mm
                    </div>
                    <div className="text-[9px] text-slate-400 font-medium">
                      {liveWeather.precipitation_probability ?? 0}% prob
                    </div>
                  </div>

                  <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-sky-100/60 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                      <Eye className="w-3 h-3 text-amber-500" /> Visibility
                    </div>
                    <div className={`font-bold mt-0.5 ${liveWeather.visibility_km < 3 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                      {liveWeather.visibility_km} km
                    </div>
                    <div className="text-[9px] text-slate-400 font-medium">
                      {liveWeather.visibility_km < 3 ? 'Caution' : 'Optimal'}
                    </div>
                  </div>

                  <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-sky-100/60 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                      <Wind className="w-3 h-3 text-teal-500" /> Wind
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {liveWeather.wind_speed_kmh} km/h
                    </div>
                    <div className="text-[9px] text-slate-400 font-medium">
                      Gust {liveWeather.wind_gusts_kmh ?? Math.round(liveWeather.wind_speed_kmh * 1.3)} km/h
                    </div>
                  </div>

                  <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-sky-100/60 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                      <Droplets className="w-3 h-3 text-blue-500" /> Humidity
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {liveWeather.humidity_percent ?? 55}%
                    </div>
                  </div>

                  <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-sky-100/60 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                      <Gauge className="w-3 h-3 text-indigo-500" /> Pressure
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {liveWeather.pressure_hpa ?? 1013} hPa
                    </div>
                  </div>

                  <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-sky-100/60 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
                      <Activity className="w-3 h-3 text-emerald-500" /> Road Grip
                    </div>
                    <div className={`font-bold mt-0.5 ${liveWeather.precipitation_mm > 2 ? 'text-amber-500' : 'text-emerald-500'}`}>
                      {liveWeather.precipitation_mm > 5 ? 'Wet / Slick' : liveWeather.precipitation_mm > 0 ? 'Damp' : 'Dry & Firm'}
                    </div>
                  </div>
                </div>

                {/* 6-Hour Hourly Weather Forecast Micro-strip */}
                {liveWeather.hourly_forecast && liveWeather.hourly_forecast.length > 0 && (
                  <div className="pt-2 border-t border-sky-100 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>Upcoming 6-Hour Live Radar Forecast</span>
                      <span className="text-[9px] text-slate-500">Hourly Intervals</span>
                    </div>
                    <div className="grid grid-cols-6 gap-1 text-center">
                      {liveWeather.hourly_forecast.slice(0, 6).map((h, i) => (
                        <div key={i} className="p-1.5 bg-white/60 dark:bg-slate-900/60 rounded-lg border border-slate-100 dark:border-slate-800">
                          <div className="text-[9px] font-bold text-slate-400">{h.time}</div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{h.temperature_c}°</div>
                          <div className="text-[8px] text-sky-600 dark:text-sky-400 font-semibold">{h.precipitation_probability}% rain</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Simulation Controls & What-If Modifiers */}
            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Active Risk Modifier
                </label>
                <select
                  value={weatherCondition}
                  onChange={(e) => setWeatherCondition(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Clear Sky">Clear Sky (Optimal)</option>
                  <option value="Light Rain">Light Rain / Drizzle</option>
                  <option value="Heavy Rain">Heavy Downpour</option>
                  <option value="Dense Fog">Dense Visibility Fog</option>
                  <option value="Thunderstorm">Thunderstorm Hazard</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Traffic Congestion
                </label>
                <select
                  value={trafficLevel}
                  onChange={(e) => setTrafficLevel(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Low">Low Flow</option>
                  <option value="Medium">Moderate Flow</option>
                  <option value="High">Heavy Commute</option>
                  <option value="Congested">Severe Congestion</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                {isNightTime ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                Night Driving (Reduced Visibility)
              </div>
              <input
                type="checkbox"
                checked={isNightTime}
                onChange={(e) => setIsNightTime(e.target.checked)}
                className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
              />
            </div>

            {/* Live Simulation Button */}
            <div className="pt-1">
              <button
                onClick={isSimulationActive ? stopLiveSimulation : startLiveSimulation}
                className={`w-full py-2.5 rounded-xl font-extrabold text-xs transition-all shadow flex items-center justify-center gap-2 uppercase tracking-wider ${
                  isSimulationActive
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {isSimulationActive ? <Square className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-slate-950" />}
                {isSimulationActive ? 'Stop Live Simulation' : 'Start Live Risk Simulation'}
              </button>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: Interactive Leaflet Map & PRAS Risk Score Engine */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Interactive Leaflet Map */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
              <span className="uppercase tracking-wider text-[10px]">Interactive PRAS Safety Map</span>
              <span className="flex items-center gap-2 text-[11px]">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Very High
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" /> High
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Med
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Low
              </span>
            </div>
            
            <LeafletMap
              center={selectedCoords}
              selectedCoords={selectedCoords}
              routeScenario={selectedScenario}
              activeHazards={hazards}
              accidents={accidents}
              height="380px"
              onMapClickLocation={handleMapClick}
              showHotspotsHeatmap={true}
            />
          </div>

          {/* PRAS Relative Risk Evaluation Score Card */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 bg-white dark:bg-slate-900">
            
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
                  PRAS Predicted Accident Risk Score
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-black text-slate-900 dark:text-white">
                    {evaluatedResult.risk_score}
                  </span>
                  <span className="text-sm text-slate-400 font-bold">/ 100</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shadow-sm ${badgeStyle.bg} ${badgeStyle.text} ${badgeStyle.border}`}
                  >
                    {riskLevel4} RISK
                  </span>
                </div>
              </div>

              {/* Alternative Route Toggle Button */}
              {selectedScenario?.alternative_route && (
                <button
                  onClick={() => setUseAlternativeRoute(!useAlternativeRoute)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 uppercase tracking-wider ${
                    useAlternativeRoute
                      ? 'bg-slate-900 text-white border-slate-800 shadow'
                      : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                  {useAlternativeRoute ? 'Viewing Safer Alternative' : 'View Safer Alternative Route'}
                </button>
              )}
            </div>

            {/* Alternative Route Benefit Callout */}
            {selectedScenario?.alternative_route && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold mb-0.5 uppercase tracking-wider text-[10px] text-amber-800 dark:text-amber-300">
                    Alternative Route Available: {selectedScenario.alternative_route.name}
                  </div>
                  <div>{selectedScenario.alternative_route.safety_benefit}</div>
                </div>
              </div>
            )}

            {/* Explainable AI: Factor Breakdown Bars */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Explainable Risk Factor Breakdown
                </h4>
                <span className="text-[10px] font-mono text-slate-400">
                  Total Weight: 100%
                </span>
              </div>

              <div className="space-y-3">
                {evaluatedResult.factors.map((f, i) => (
                  <div key={i} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {f.factor} <span className="text-[10px] text-slate-400">({f.weightPercentage}% weight)</span>
                      </span>
                      <span
                        className={`font-black ${
                          f.score > 60
                            ? 'text-rose-600 dark:text-rose-400'
                            : f.score > 35
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {f.score} / 100
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          f.score > 60 ? 'bg-rose-500' : f.score > 35 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${f.score}%` }}
                      />
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-normal">
                      {f.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Nearby Historical Accident Context */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <BarChart2 className="w-3.5 h-3.5 text-amber-500" />
                  Historical Accident Context (2km Radius)
                </span>
                <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-bold">
                  Historical Database
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <div className="text-slate-500 text-[10px]">Nearby Crash Clusters</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">{nearbyAccidents.length} recorded incidents</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">Severe / Fatal Incidents</div>
                  <div className="font-bold text-rose-600 dark:text-rose-400 text-sm">{severeAccidentCount} high-severity</div>
                </div>
              </div>
            </div>

            {/* 24-48 Hour Forecast Timeline Section */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-500" />
                  24–48 Hour Risk Forecast
                </h4>
                <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold uppercase">
                  Model Projection
                </span>
              </div>

              {/* Recharts Area Chart */}
              <div className="h-44 w-full bg-slate-50 dark:bg-slate-800/40 rounded-xl p-2 border border-slate-200 dark:border-slate-800">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecastTimeline}>
                    <defs>
                      <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="timeLabel" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="p-2 bg-slate-900 text-white rounded-lg text-xs shadow-lg border border-slate-700">
                              <div className="font-bold">{data.timeLabel}</div>
                              <div>Risk Score: <strong>{data.riskScore}/100</strong> ({data.riskLevel})</div>
                              <div className="text-[10px] text-slate-400">Weather: {data.weather} | Traffic: {data.traffic}</div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area type="monotone" dataKey="riskScore" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#riskGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Actionable AI Safety Recommendations */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                AI Decision-Support Recommendations
              </h4>
              <div className="space-y-2">
                {evaluatedResult.safety_recommendations.map((rec, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Gemini Safety Assistant Trigger Card */}
            <div className="p-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl shadow-md border border-indigo-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
                  <h4 className="text-sm font-bold">Ask Gemini AI Safety Assistant</h4>
                </div>
                <button
                  onClick={() => setIsGeminiOpen(!isGeminiOpen)}
                  className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-xs hover:bg-amber-400 transition-all uppercase tracking-wider"
                >
                  {isGeminiOpen ? 'Hide Assistant' : 'Open Assistant'}
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Gemini analyzes this exact PRAS location, weather, traffic, and crash history snapshot to answer questions and offer context.
              </p>

              {/* Drawer Content when Open */}
              {isGeminiOpen && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  
                  {/* Quick Prompt Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => handleAskGemini('Why is this location assigned a high risk score?')}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-[11px] font-medium border border-slate-700 transition-all text-left"
                    >
                      "Why is this location high risk?"
                    </button>
                    <button
                      onClick={() => handleAskGemini('What preventive driving actions should I take for these weather conditions?')}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-[11px] font-medium border border-slate-700 transition-all text-left"
                    >
                      "What preventive driving actions should I take?"
                    </button>
                    <button
                      onClick={() => handleAskGemini('Summarize the 24 to 48 hour safety forecast for drivers.')}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-[11px] font-medium border border-slate-700 transition-all text-left"
                    >
                      "Summarize the 24-48h forecast"
                    </button>
                  </div>

                  {/* Input form */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={geminiPrompt}
                      onChange={(e) => setGeminiPrompt(e.target.value)}
                      placeholder="Ask Gemini about this route or location safety..."
                      className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      onClick={() => handleAskGemini()}
                      disabled={isGeminiThinking}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all"
                    >
                      {isGeminiThinking ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Ask
                    </button>
                  </div>

                  {/* Gemini Output Display */}
                  {geminiResponse && (
                    <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 text-xs text-slate-200 space-y-2 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                      {geminiResponse}
                    </div>
                  )}

                </div>
              )}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
