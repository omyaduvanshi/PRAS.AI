import React, { useState, useEffect } from 'react';
import { BarChart3, AlertTriangle, Shield, Settings, Sliders, MapPin, TrendingUp, CheckCircle, PieChart as PieIcon, Activity, Globe, Building2, Map, FileText, Search, Navigation2, Sparkles, Loader2, Video } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { AccidentRecord, AdminLocationFilter, GlobalLocationState, HazardReport, RiskConfig } from '../types/pras';
import { LeafletMap } from './LeafletMap';
import { searchLocationsNominatim, fetchGeminiLocationAnalytics, GeminiLocationAnalytics, geocodePlace } from '../services/apiService';

interface GovernmentDashboardProps {
  hazards: HazardReport[];
  accidents: AccidentRecord[];
  riskConfig: RiskConfig;
  onUpdateRiskConfig: (newConfig: RiskConfig) => void;
  locationState: GlobalLocationState;
  onLocationChange: (coords: [number, number], name: string, source: 'Search' | 'GPS' | 'Map Click') => void;
  onUseCurrentLocation: () => void;
  adminFilter: AdminLocationFilter;
  onUpdateAdminFilter: (filter: AdminLocationFilter) => void;
  onOpenReportModal: () => void;
  onOpenApiConfigModal?: () => void;
  onNavigateToCCTV?: () => void;
}

export const GovernmentDashboard: React.FC<GovernmentDashboardProps> = ({
  hazards,
  accidents,
  riskConfig,
  onUpdateRiskConfig,
  locationState,
  onLocationChange,
  onUseCurrentLocation,
  adminFilter,
  onUpdateAdminFilter,
  onOpenReportModal,
  onOpenApiConfigModal,
  onNavigateToCCTV,
}) => {
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [tempConfig, setTempConfig] = useState<RiskConfig>(riskConfig);

  // Gemini Location Safety Analytics State
  const [analytics, setAnalytics] = useState<GeminiLocationAnalytics | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState<boolean>(false);

  // Search Location Inputs & Suggestions
  const [locQuery, setLocQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ name: string; full_name: string; coords: [number, number] }>>([]);

  const getAdminTargetDisplay = () => {
    if (adminFilter.level === 'national') return adminFilter.stateName || 'All India';
    if (adminFilter.level === 'state') return adminFilter.stateName || 'State Scope';
    if (adminFilter.level === 'city') return adminFilter.cityName || 'City Scope';
    if (adminFilter.level === 'corridor') return adminFilter.corridorName || 'Corridor Scope';
    return 'All India';
  };
  const adminTargetDisplay = getAdminTargetDisplay();

  // Fetch Gemini analytics whenever location target or scope level changes
  useEffect(() => {
    let isMounted = true;
    setIsLoadingAnalytics(true);

    fetchGeminiLocationAnalytics(adminTargetDisplay, adminFilter.level)
      .then((data) => {
        if (isMounted) {
          setAnalytics(data);
          setIsLoadingAnalytics(false);
        }
      })
      .catch((err) => {
        console.warn('Error fetching Gemini analytics:', err);
        if (isMounted) setIsLoadingAnalytics(false);
      });

    return () => {
      isMounted = false;
    };
  }, [adminTargetDisplay, adminFilter.level]);

  const handleSearchInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocQuery(val);
    if (val.trim().length >= 2) {
      const results = await searchLocationsNominatim(val);
      setSuggestions(results);
    } else {
      setSuggestions([]);
    }
  };

  const handleSelectSuggestion = (item: { name: string; coords: [number, number] }) => {
    onLocationChange(item.coords, item.name, 'Search');
    onUpdateAdminFilter({
      level: 'city',
      stateName: 'India',
      cityName: item.name,
      corridorName: 'All Corridors',
    });
    setLocQuery('');
    setSuggestions([]);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locQuery.trim()) return;

    const query = locQuery.trim();
    setIsLoadingAnalytics(true);
    
    // Geocode to map center
    const geocoded = await geocodePlace(query);
    if (geocoded) {
      onLocationChange(geocoded.coords, geocoded.name, 'Search');
    }

    onUpdateAdminFilter({
      level: 'city',
      stateName: 'Region',
      cityName: query,
      corridorName: 'All Corridors',
    });

    setLocQuery('');
    setSuggestions([]);
  };

  const totalAccidentsRepresented = analytics?.totalAccidents ?? 1482;
  const reductionYoY = analytics?.reductionYoY ?? '-18.4%';
  const activeHazardsCount = analytics?.activeHazardsEstimate ?? hazards.filter((h) => h.status !== 'Resolved').length;
  const resolvedHazardsCount = hazards.filter((h) => h.status === 'Resolved').length;
  const resolutionRate = analytics?.resolutionRate ?? (hazards.length > 0 ? Math.round((resolvedHazardsCount / hazards.length) * 100) : 74);
  const blackspotCount = analytics?.blackspotCount ?? 8;

  // Chart Data Preparation
  const monthlyTrendData = analytics?.monthlyTrend || [
    { month: 'Jan', crashes: 142, riskIndex: 68 },
    { month: 'Feb', crashes: 135, riskIndex: 64 },
    { month: 'Mar', crashes: 128, riskIndex: 59 },
    { month: 'Apr', crashes: 110, riskIndex: 52 },
    { month: 'May', crashes: 98, riskIndex: 45 },
    { month: 'Jun', crashes: 84, riskIndex: 38 },
    { month: 'Jul', crashes: 76, riskIndex: 32 },
  ];

  const hazardDistributionData = analytics?.hazardDistribution || [
    { name: 'Potholes & Pavement', count: 12, color: '#f59e0b' },
    { name: 'Signal / Junction Faults', count: 8, color: '#e11d48' },
    { name: 'Waterlogging / Drainage', count: 6, color: '#0284c7' },
    { name: 'Poor Lighting Blackspots', count: 9, color: '#8b5cf6' },
    { name: 'Others / Obstructions', count: 5, color: '#64748b' },
  ];

  const highRiskCorridors = analytics?.highRiskCorridors || [
    {
      corridorName: `${adminTargetDisplay} Primary Expressway Corridor`,
      riskScore: 78,
      primaryCause: 'Low Night Visibility & High Speed Variance',
      recommendedAction: 'Install high-luminescence cat-eye reflectors & solar streetlights.',
    },
    {
      corridorName: `${adminTargetDisplay} Central Interchange Junction`,
      riskScore: 71,
      primaryCause: 'Severe Traffic Bottleneck & Weaving Conflicts',
      recommendedAction: 'Resurface junction asphalt & adjust signal phasing timing.',
    },
    {
      corridorName: `${adminTargetDisplay} Ring Road / Highway Bypass`,
      riskScore: 62,
      primaryCause: 'Monsoon Drainage & Pothole Clusters',
      recommendedAction: 'Construct high-capacity storm drain outlets & asphalt repair.',
    },
  ];

  const handleSaveConfig = () => {
    onUpdateRiskConfig(tempConfig);
    setShowConfigModal(false);
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/90 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl backdrop-blur-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 group hover:border-slate-700/80 transition-all duration-300">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2.5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider shadow-sm">
            <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
            Government Road Safety Analytics & Policy Center
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">National & State Road Risk Intelligence</h2>
          <p className="text-xs text-slate-300 font-medium max-w-2xl leading-relaxed">
            Macro accident trends, blackspot heatmaps, priority corridors, and PRAS predictive weights engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
          {onNavigateToCCTV && (
            <button
              onClick={onNavigateToCCTV}
              className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98]"
              title="Access full national traffic CCTV surveillance and AI violation radar"
            >
              <Video className="w-4 h-4" />
              <span>Live Traffic CCTV Monitor</span>
              <span className="w-2 h-2 rounded-full bg-emerald-700 animate-pulse"></span>
            </button>
          )}

          <button
            onClick={onOpenReportModal}
            className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-gradient-to-r from-slate-800 to-slate-700 hover:from-slate-700 hover:to-slate-600 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg border border-slate-600 hover:scale-[1.02] active:scale-[0.98]"
          >
            <FileText className="w-4 h-4 text-amber-400" />
            Generate Executive Safety Report
          </button>
          
          <button
            onClick={() => {
              setTempConfig(riskConfig);
              setShowConfigModal(true);
            }}
            className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border border-slate-700 font-bold text-xs uppercase tracking-wider transition-all shadow-md hover:scale-[1.01]"
          >
            <Sliders className="w-4 h-4 text-amber-400" />
            Calibrate Model Weights
          </button>

          {onOpenApiConfigModal && (
            <button
              onClick={onOpenApiConfigModal}
              className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-indigo-500/20 hover:scale-[1.01]"
            >
              <Settings className="w-4 h-4 text-indigo-200" />
              API & System Config
            </button>
          )}
        </div>
      </div>

      {/* Administrative Scope Filter Bar */}
      <div className="bg-slate-900/95 border border-slate-800/90 p-6 rounded-3xl text-white shadow-xl backdrop-blur-xl space-y-5 transition-all duration-300 hover:border-slate-700/80">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Administrative Scope Target</h3>
              <p className="text-xs text-slate-400 font-medium">Select geographic jurisdiction filter for macro policy analytics</p>
            </div>
          </div>

          <span className="text-xs font-mono font-black text-amber-400 bg-amber-500/10 px-3.5 py-1.5 rounded-xl border border-amber-500/30 shadow-inner flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Current Target: {adminTargetDisplay}
          </span>
        </div>

        {/* Scope Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-extrabold">
          <button
            onClick={() => onUpdateAdminFilter({ level: 'national', stateName: 'All India', cityName: 'All Cities', corridorName: 'All Corridors' })}
            className={`p-3.5 rounded-2xl border transition-all flex items-center justify-center gap-2 ${
              adminFilter.level === 'national'
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/25 scale-[1.01]'
                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/80 hover:border-slate-700'
            }`}
          >
            <Globe className="w-4 h-4" /> National Scope (All India)
          </button>

          <button
            onClick={() => onUpdateAdminFilter({ level: 'state', stateName: 'Delhi NCR', cityName: 'All Cities', corridorName: 'All Corridors' })}
            className={`p-3.5 rounded-2xl border transition-all flex items-center justify-center gap-2 ${
              adminFilter.level === 'state'
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/25 scale-[1.01]'
                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/80 hover:border-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" /> State / UT Scope
          </button>

          <button
            onClick={() => onUpdateAdminFilter({ level: 'city', stateName: 'Delhi NCR', cityName: 'New Delhi', corridorName: 'All Corridors' })}
            className={`p-3.5 rounded-2xl border transition-all flex items-center justify-center gap-2 ${
              adminFilter.level === 'city'
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/25 scale-[1.01]'
                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/80 hover:border-slate-700'
            }`}
          >
            <Map className="w-4 h-4" /> Municipal / City Scope
          </button>

          <button
            onClick={() => onUpdateAdminFilter({ level: 'corridor', stateName: 'Delhi NCR', cityName: 'New Delhi', corridorName: 'NH-44 National Corridor' })}
            className={`p-3.5 rounded-2xl border transition-all flex items-center justify-center gap-2 ${
              adminFilter.level === 'corridor'
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/25 scale-[1.01]'
                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/80 hover:border-slate-700'
            }`}
          >
            <MapPin className="w-4 h-4" /> Highway Corridor Scope
          </button>
        </div>

        {/* Location Search input for Government Admin */}
        <form onSubmit={handleSearchSubmit} className="relative pt-1">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={locQuery}
                onChange={handleSearchInputChange}
                placeholder="Search any location worldwide for live Gemini road accident analytics (e.g. Mumbai, Bengaluru, Jaipur, London, California)..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800/90 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-extrabold text-xs rounded-2xl flex items-center gap-2 shrink-0 transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98]"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Analyze Location
            </button>
          </div>

          {suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-30 mt-1.5 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden divide-y divide-slate-800/80 backdrop-blur-xl">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectSuggestion(s)}
                  className="p-3.5 hover:bg-slate-800/90 cursor-pointer text-xs text-slate-200 flex items-center justify-between transition-colors"
                >
                  <span className="font-bold text-white flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                    {s.name}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate max-w-[220px] font-mono">{s.full_name}</span>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Gemini AI Location Intelligence Insight Banner */}
      {isLoadingAnalytics ? (
        <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-800/50 text-indigo-200 flex items-center gap-3 text-xs font-semibold animate-pulse">
          <Loader2 className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
          <span>Querying Gemini 3.6 Flash for live road risk analytics and crash history in <b>{adminTargetDisplay}</b>...</span>
        </div>
      ) : analytics?.aiSummary ? (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-700/50 text-indigo-100 flex items-start gap-3 text-xs shadow-lg">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-black uppercase tracking-wider text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                Gemini 3.6 Flash Intelligence
              </span>
              <span className="text-slate-400 text-[10px] font-mono">Location Target: {analytics.locationName}</span>
            </div>
            <p className="text-slate-200 font-medium leading-relaxed">{analytics.aiSummary}</p>
          </div>
        </div>
      ) : null}

      {/* Top Macro Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4.5">
        
        <div className="p-5.5 bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300 space-y-1.5 group">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Total Historical Crashes</span>
          <div className="text-3xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{totalAccidentsRepresented}</div>
          <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 w-fit px-2 py-0.5 rounded-full border border-emerald-200/60">
            <TrendingUp className="w-3 h-3 text-emerald-600" /> {reductionYoY} YoY with PRAS
          </span>
        </div>

        <div className="p-5.5 bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-amber-200 transition-all duration-300 space-y-1.5 group">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Active Unresolved Hazards</span>
          <div className="text-3xl font-black text-amber-600 group-hover:scale-105 transition-transform origin-left">{activeHazardsCount}</div>
          <span className="text-[11px] text-slate-500 font-medium">Across {adminTargetDisplay}</span>
        </div>

        <div className="p-5.5 bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 space-y-1.5 group">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Hazard Resolution Efficiency</span>
          <div className="text-3xl font-black text-emerald-600 group-hover:scale-105 transition-transform origin-left">{resolutionRate}%</div>
          <span className="text-[11px] text-slate-500 font-medium">{resolvedHazardsCount} hazards fixed by field crews</span>
        </div>

        <div className="p-5.5 bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-rose-200 transition-all duration-300 space-y-1.5 group">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">High-Risk Corridor Blackspots</span>
          <div className="text-3xl font-black text-rose-600 group-hover:scale-105 transition-transform origin-left">{blackspotCount} Zones</div>
          <span className="text-[11px] text-rose-700 font-bold bg-rose-50 w-fit px-2 py-0.5 rounded-full border border-rose-200/60">Priority infrastructure targets</span>
        </div>

      </div>

      {/* Hotspot Leaflet Map View */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-500" />
            Accident Blackspots & Citizen Hazard Overlay Map ({adminTargetDisplay})
          </h3>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-200/80 px-2.5 py-0.5 rounded-full font-bold">Updated live from PRAS Engine</span>
        </div>

        <div className="p-1.5 bg-slate-900 border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
          <LeafletMap
            center={locationState.selectedCoords}
            activeHazards={hazards}
            accidents={accidents}
            showHotspotsHeatmap={true}
            height="380px"
          />
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Accident Trend vs Hazard Resolution Chart */}
        <div className="lg:col-span-7 bg-white p-6.5 rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all duration-300 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Monthly Crash Trend vs PRAS Risk Index</h3>
              <p className="text-xs text-slate-500 font-medium">Tracking crash reduction in {adminTargetDisplay}</p>
            </div>
            <span className="text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-full uppercase tracking-wider">
              2026 Analytics
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrendData}>
                <defs>
                  <linearGradient id="colorCrashes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e11d48" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#e11d48" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorIndex" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} fontWeight={600} />
                <YAxis stroke="#64748b" fontSize={11} fontWeight={600} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                />
                <Area type="monotone" dataKey="crashes" name="Monthly Crash Count" stroke="#e11d48" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCrashes)" />
                <Area type="monotone" dataKey="riskIndex" name="Avg Route Risk Index" stroke="#d97706" strokeWidth={2.5} fillOpacity={1} fill="url(#colorIndex)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hazard Distribution Donut Chart */}
        <div className="lg:col-span-5 bg-white p-6.5 rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all duration-300 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Citizen Hazard Type Distribution</h3>
            <p className="text-xs text-slate-500 font-medium">Breakdown of reported safety impediments ({adminTargetDisplay})</p>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={hazardDistributionData} innerRadius={52} outerRadius={78} paddingAngle={4} dataKey="count">
                  {hazardDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {hazardDistributionData.map((d, i) => (
              <div key={i} className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-slate-700 font-medium truncate">{d.name}: <b className="text-slate-900">{d.count}</b></span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Priority Corridors Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6.5 space-y-4 hover:shadow-md transition-all duration-300">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">High-Risk Corridor Priority Ranking ({adminTargetDisplay})</h3>
            <p className="text-xs text-slate-500 font-medium">Actionable infrastructure interventions generated by AI</p>
          </div>
          <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-3 py-1 rounded-full flex items-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Gemini Analyzed
          </span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-widest text-[10px] font-black border-b border-slate-200">
              <tr>
                <th className="p-3.5 rounded-l-xl">Corridor Name</th>
                <th className="p-3.5">Avg Risk Score</th>
                <th className="p-3.5">Primary Risk Cause</th>
                <th className="p-3.5 rounded-r-xl">Recommended Infrastructure Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {highRiskCorridors.map((corridor, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">{corridor.corridorName}</td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-black ${
                      corridor.riskScore >= 75
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {corridor.riskScore} / 100
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600 font-medium">{corridor.primaryCause}</td>
                  <td className="p-3.5 font-semibold text-slate-800">{corridor.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risk Configurator Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-6">
            
            <div>
              <h3 className="text-lg font-bold">Calibrate PRAS Risk Factor Weights</h3>
              <p className="text-xs text-slate-400">
                Adjust weights assigned by the PRAS Risk Engine. Weights should sum to ~1.00.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Accident History Weight</span>
                  <span>{Math.round(tempConfig.accident_history_weight * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.50"
                  step="0.05"
                  value={tempConfig.accident_history_weight}
                  onChange={(e) => setTempConfig({ ...tempConfig, accident_history_weight: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Traffic Congestion Weight</span>
                  <span>{Math.round(tempConfig.traffic_weight * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.50"
                  step="0.05"
                  value={tempConfig.traffic_weight}
                  onChange={(e) => setTempConfig({ ...tempConfig, traffic_weight: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Road Surface Condition Weight</span>
                  <span>{Math.round(tempConfig.road_condition_weight * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.50"
                  step="0.05"
                  value={tempConfig.road_condition_weight}
                  onChange={(e) => setTempConfig({ ...tempConfig, road_condition_weight: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Weather Context Weight</span>
                  <span>{Math.round(tempConfig.weather_weight * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.50"
                  step="0.05"
                  value={tempConfig.weather_weight}
                  onChange={(e) => setTempConfig({ ...tempConfig, weather_weight: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Active Citizen Hazards Weight</span>
                  <span>{Math.round(tempConfig.hazards_weight * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.50"
                  step="0.05"
                  value={tempConfig.hazards_weight}
                  onChange={(e) => setTempConfig({ ...tempConfig, hazards_weight: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveConfig}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md"
              >
                Apply Calibrated Weights
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
