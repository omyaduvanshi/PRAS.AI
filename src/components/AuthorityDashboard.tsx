import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Eye, Filter, MapPin, Search, ShieldAlert, Sparkles, Building2, User, ChevronRight, MessageSquare, Navigation2, FileText, RefreshCw, Cpu, CloudRain, Car, Globe, Loader2, Zap, ArrowUpRight, Check } from 'lucide-react';
import { GlobalLocationState, HazardReport, ReportStatus, UserProfile } from '../types/pras';
import { LeafletMap } from './LeafletMap';
import { searchLocationsNominatim, geocodePlace, fetchLiveHazardsForLocation } from '../services/apiService';

interface AuthorityDashboardProps {
  currentUser: UserProfile | null;
  hazards: HazardReport[];
  onUpdateHazardStatus: (id: string, newStatus: ReportStatus, authorityRemark?: string) => void;
  onResetHazards?: () => void;
  onSetHazards?: (hazards: HazardReport[]) => void;
  onAddHazards?: (hazards: HazardReport[]) => void;
  locationState: GlobalLocationState;
  onLocationChange: (coords: [number, number], name: string, source: 'Search' | 'GPS' | 'Map Click') => void;
  onUseCurrentLocation: () => void;
  onOpenReportModal: () => void;
}

export const AuthorityDashboard: React.FC<AuthorityDashboardProps> = ({
  currentUser,
  hazards,
  onUpdateHazardStatus,
  onResetHazards,
  onSetHazards,
  onAddHazards,
  locationState,
  onLocationChange,
  onUseCurrentLocation,
  onOpenReportModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [selectedHazard, setSelectedHazard] = useState<HazardReport | null>(null);

  // Search Location Inputs & Suggestions
  const [locQuery, setLocQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ name: string; full_name: string; coords: [number, number] }>>([]);
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);

  // Live Internet Grounding Fetch State
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [liveFeedbackMessage, setLiveFeedbackMessage] = useState<string | null>(null);
  const [activeDataSource, setActiveDataSource] = useState<string>('Official MoRTH & Live Internet Feed');

  // Inspector Drawer States
  const [remarkText, setRemarkText] = useState('');

  const handleSearchInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocQuery(val);
    if (val.trim().length >= 2) {
      setIsSearchingLoc(true);
      const results = await searchLocationsNominatim(val);
      setSuggestions(results);
      setIsSearchingLoc(false);
    } else {
      setSuggestions([]);
    }
  };

  const handleSelectSuggestion = async (item: { name: string; coords: [number, number] }) => {
    onLocationChange(item.coords, item.name, 'Search');
    setLocQuery('');
    setSuggestions([]);
    // Automatically trigger live internet hazard fetch for the selected place
    await handleFetchLiveHazardsForPlace(item.name, item.coords);
  };

  const handleMapClick = (lat: number, lng: number) => {
    const name = `Target Coords (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    onLocationChange([lat, lng], name, 'Map Click');
  };

  // Fetch Live Real Hazards from Internet for ANY place
  const handleFetchLiveHazardsForPlace = async (placeName: string, customCoords?: [number, number]) => {
    if (!placeName || placeName.trim().length === 0) return;
    setIsFetchingLive(true);
    setLiveFeedbackMessage(`Scanning live internet traffic & hazard reports for "${placeName}"...`);

    try {
      let coords = customCoords;
      if (!coords) {
        const geo = await geocodePlace(placeName);
        if (geo) {
          coords = geo.coords;
          onLocationChange(coords, geo.name, 'Search');
        } else {
          coords = locationState.selectedCoords;
          onLocationChange(coords, placeName, 'Search');
        }
      }

      const result = await fetchLiveHazardsForLocation(placeName, coords);

      if (result && Array.isArray(result.hazards) && result.hazards.length > 0) {
        if (onSetHazards) {
          onSetHazards(result.hazards);
        } else if (onAddHazards) {
          onAddHazards(result.hazards);
        }
        setActiveDataSource(result.source || 'Live Internet Google Search Grounding');
        setLiveFeedbackMessage(`✓ Retrieved ${result.hazards.length} verified real-time hazard reports for ${placeName} from the internet!`);
      } else {
        setLiveFeedbackMessage(`No new hazard alerts found for ${placeName}. Displaying baseline civil safety ledger.`);
      }
    } catch (err) {
      console.error('Failed to fetch live hazards from internet:', err);
      setLiveFeedbackMessage(`Unable to connect to live internet feed. Retaining active ledger records.`);
    } finally {
      setIsFetchingLive(false);
      setTimeout(() => {
        setLiveFeedbackMessage(null);
      }, 6000);
    }
  };

  // Quick search presets
  const popularCities = [
    { name: 'Connaught Place, New Delhi', coords: [28.6139, 77.2090] as [number, number] },
    { name: 'Silk Board, Bengaluru', coords: [12.9716, 77.5946] as [number, number] },
    { name: 'Western Express Highway, Mumbai', coords: [19.0760, 72.8777] as [number, number] },
    { name: 'Jaipur Bypass (NH-48), Rajasthan', coords: [26.9124, 75.7873] as [number, number] },
    { name: 'Park Street, Kolkata', coords: [22.5726, 88.3639] as [number, number] },
    { name: 'Gachibowli ORR, Hyderabad', coords: [17.3850, 78.4867] as [number, number] },
    { name: 'Times Square, New York', coords: [40.7580, -73.9855] as [number, number] },
    { name: 'Trafalgar Square, London', coords: [51.5080, -0.1281] as [number, number] },
  ];

  // Filter Hazards
  const filteredHazards = hazards.filter((h) => {
    const matchesSearch =
      h.report_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.hazard_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.location_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.citizen_name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || h.status === statusFilter;
    const matchesSeverity = severityFilter === 'All' || h.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

  // KPI Calculations
  const totalCount = hazards.length;
  const pendingCount = hazards.filter((h) => h.status === 'Submitted').length;
  const reviewCount = hazards.filter((h) => h.status === 'Under Review').length;
  const actionCount = hazards.filter((h) => h.status === 'Action Taken').length;
  const resolvedCount = hazards.filter((h) => h.status === 'Resolved').length;
  const criticalCount = hazards.filter((h) => h.severity === 'Critical' || h.severity === 'High').length;

  const handleApplyStatusUpdate = (status: ReportStatus) => {
    if (!selectedHazard) return;
    onUpdateHazardStatus(selectedHazard.id, status, remarkText);

    // Update local modal state
    setSelectedHazard({
      ...selectedHazard,
      status,
      authority_remark: remarkText || selectedHazard.authority_remark,
      updated_at: new Date().toISOString(),
    });
    setRemarkText('');
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header Banner */}
      <div className="bg-[#0F172A] text-white p-6 sm:p-8 rounded-3xl border border-slate-700/80 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            Authority Hazard Operations & Location Safety Reports
          </div>
          <h2 className="text-2xl sm:text-3xl font-black">Department Dispatch Portal</h2>
          <p className="text-xs text-slate-300">
            Jurisdiction: <b>{currentUser?.agencyName || 'MoRTH — Ministry of Road Transport & Highways'}</b> • Data Mode: <span className="text-emerald-400 font-bold">Live Internet Grounding Active</span>
          </p>
        </div>

        <button
          onClick={onOpenReportModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg shrink-0"
        >
          <FileText className="w-4 h-4" />
          Generate Location Report
        </button>
      </div>

      {/* Live Internet Hazard Intelligence Search & Location Bar */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl text-white shadow-xl space-y-4">
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-black text-slate-400 tracking-widest flex items-center gap-1.5">
                <span>Active Target Jurisdiction & Live Internet Feed</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <div className="text-base font-black text-white flex items-center gap-2">
                <span>{locationState.locationName}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-indigo-300 border border-slate-700">
                  {activeDataSource}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleFetchLiveHazardsForPlace(locationState.locationName, locationState.selectedCoords)}
              disabled={isFetchingLive}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
              title="Query real-time internet hazard & safety reports for current target location"
            >
              {isFetchingLive ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {isFetchingLive ? 'Fetching Internet Data...' : 'Fetch Live Internet Hazards for This Place'}
            </button>

            <button
              onClick={onUseCurrentLocation}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 font-bold text-xs flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
            >
              <Navigation2 className="w-3.5 h-3.5" /> Use My Current GPS
            </button>
          </div>
        </div>

        {/* Search Any Place in the World Input */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={locQuery}
              onChange={handleSearchInputChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && locQuery.trim()) {
                  handleFetchLiveHazardsForPlace(locQuery.trim());
                  setLocQuery('');
                  setSuggestions([]);
                }
              }}
              placeholder="Search ANY place, city, highway, or landmark in the world to load its original internet road hazard reports (e.g. New Delhi, Bengaluru, Mumbai, Jaipur, London, Tokyo, Times Square)..."
              className="w-full pl-10 pr-28 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition-all"
            />
            <button
              onClick={() => {
                if (locQuery.trim()) {
                  handleFetchLiveHazardsForPlace(locQuery.trim());
                  setLocQuery('');
                  setSuggestions([]);
                }
              }}
              disabled={!locQuery.trim() || isFetchingLive}
              className="absolute right-1.5 top-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-[11px] font-bold transition-all flex items-center gap-1"
            >
              <Globe className="w-3 h-3" />
              Fetch Live
            </button>
          </div>

          {suggestions.length > 0 && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl shadow-2xl overflow-hidden divide-y divide-slate-800/80">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectSuggestion(s)}
                  className="p-3 hover:bg-slate-800/90 cursor-pointer text-xs text-slate-200 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="font-bold text-white">{s.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 truncate max-w-[280px]">{s.full_name}</span>
                </div>
              ))}
            </div>
          )}

          {/* Quick Popular City Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" /> Quick Place Feeds:
            </span>
            {popularCities.map((city) => (
              <button
                key={city.name}
                onClick={() => {
                  onLocationChange(city.coords, city.name, 'Search');
                  handleFetchLiveHazardsForPlace(city.name, city.coords);
                }}
                disabled={isFetchingLive}
                className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-indigo-950 hover:text-indigo-300 hover:border-indigo-500/50 border border-slate-700/60 text-[11px] text-slate-300 font-semibold transition-all cursor-pointer"
              >
                {city.name.split(',')[0]}
              </button>
            ))}
          </div>

          {/* Live Feedback Banner */}
          {liveFeedbackMessage && (
            <div className="p-3 rounded-xl bg-indigo-950/60 border border-indigo-800 text-indigo-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              {isFetchingLive ? (
                <Loader2 className="w-4 h-4 animate-spin text-indigo-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{liveFeedbackMessage}</span>
            </div>
          )}
        </div>

      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalCount}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500 dark:text-slate-400 mt-1">Total Reports</div>
        </div>

        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl shadow-sm text-center">
          <div className="text-2xl font-black text-amber-800 dark:text-amber-300">{pendingCount}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-amber-700 dark:text-amber-400 mt-1">Pending</div>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-xl shadow-sm text-center">
          <div className="text-2xl font-black text-blue-800 dark:text-blue-300">{reviewCount}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-blue-700 dark:text-blue-400 mt-1">Under Review</div>
        </div>

        <div className="p-4 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 rounded-xl shadow-sm text-center">
          <div className="text-2xl font-black text-purple-800 dark:text-purple-300">{actionCount}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-purple-700 dark:text-purple-400 mt-1">Action Taken</div>
        </div>

        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl shadow-sm text-center">
          <div className="text-2xl font-black text-emerald-800 dark:text-emerald-300">{resolvedCount}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 dark:text-emerald-400 mt-1">Resolved</div>
        </div>

        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl shadow-sm text-center">
          <div className="text-2xl font-black text-rose-800 dark:text-rose-300">{criticalCount}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-rose-700 dark:text-rose-400 mt-1">High / Critical</div>
        </div>

      </div>

      {/* Map View */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-500" />
            Jurisdiction Hazard Map Inspector (Click map to target location)
          </h3>
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800 px-2.5 py-0.5 rounded-full">
            Center: {locationState.locationName}
          </span>
        </div>
        <div className="p-1.5 bg-slate-900 border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
          <LeafletMap
            center={locationState.selectedCoords}
            selectedCoords={locationState.selectedCoords}
            activeHazards={hazards}
            onSelectHazard={(hz) => setSelectedHazard(hz)}
            onMapClickLocation={handleMapClick}
            selectableLocation={true}
            height="380px"
          />
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchTerm.trim() && filteredHazards.length === 0) {
                handleFetchLiveHazardsForPlace(searchTerm.trim());
              }
            }}
            placeholder="Search report code, landmark, hazard type, citizen, or place..."
            className="w-full pl-10 pr-20 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all placeholder:text-slate-400"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-2.5 text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-200/60 dark:bg-slate-700 rounded px-1.5 py-0.5"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          
          {/* Quick Search Web for current keyword button */}
          {searchTerm.trim().length >= 2 && (
            <button
              onClick={() => handleFetchLiveHazardsForPlace(searchTerm.trim())}
              disabled={isFetchingLive}
              className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer"
              title="Search Internet for Real Road Hazards in this searched place"
            >
              {isFetchingLive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              Fetch Internet Reports for "{searchTerm.substring(0, 16)}"
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <option value="All">All Statuses ({hazards.length})</option>
              <option value="Submitted">Submitted (Pending)</option>
              <option value="Under Review">Under Review</option>
              <option value="Action Taken">Action Taken</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px]">Severity:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {onResetHazards && (
            <button
              onClick={onResetHazards}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer"
              title="Restore verified Google Maps & MoRTH datasets"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Sync Official Data
            </button>
          )}

        </div>

      </div>

      {/* Reports Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden space-y-0">
        <div className="px-5 py-3.5 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Citizen Hazard Dispatch Ledger
            </h4>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold flex items-center gap-1">
              <Globe className="w-2.5 h-2.5" /> Live Web Intelligence
            </span>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Showing <b className="text-slate-900 dark:text-white">{filteredHazards.length}</b> of <b className="text-slate-900 dark:text-white">{hazards.length}</b> verified reports
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] font-black border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3.5">Report Code</th>
                <th className="p-3.5">Hazard Type</th>
                <th className="p-3.5">Location & Landmark</th>
                <th className="p-3.5">Severity</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Reporter / Source</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {filteredHazards.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-800">No matching hazard reports in current view</p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        {searchTerm
                          ? `No local ledger match for "${searchTerm}". Would you like to scan the live internet for road hazard reports in this location?`
                          : 'No hazard records exist for the selected filters.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      {searchTerm && (
                        <button
                          onClick={() => handleFetchLiveHazardsForPlace(searchTerm.trim())}
                          disabled={isFetchingLive}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                        >
                          {isFetchingLive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                          Search Internet for "{searchTerm}" Hazards
                        </button>
                      )}

                      {(searchTerm || statusFilter !== 'All' || severityFilter !== 'All') && (
                        <button
                          onClick={() => {
                            setSearchTerm('');
                            setStatusFilter('All');
                            setSeverityFilter('All');
                          }}
                          className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-all cursor-pointer"
                        >
                          Clear Filters
                        </button>
                      )}

                      {onResetHazards && (
                        <button
                          onClick={onResetHazards}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition-all cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Load MoRTH Official Baseline
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredHazards.map((hz) => (
                  <tr
                    key={hz.id}
                    onClick={() => setSelectedHazard(hz)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 cursor-pointer transition-colors group"
                  >
                    <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {hz.report_code}
                    </td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">{hz.hazard_type}</td>
                    <td className="p-3.5 max-w-[240px] truncate text-slate-600 dark:text-slate-300 font-medium">
                      {hz.location_name}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full font-black text-[10px] border ${
                          hz.severity === 'Critical'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60'
                            : hz.severity === 'High'
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60'
                            : hz.severity === 'Medium'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/60'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {hz.severity}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold text-[10px] border flex items-center gap-1.5 w-fit ${
                          hz.status === 'Resolved'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                            : hz.status === 'Action Taken'
                            ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-800'
                            : hz.status === 'Under Review'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          hz.status === 'Resolved' ? 'bg-emerald-500' : hz.status === 'Action Taken' ? 'bg-purple-500' : hz.status === 'Under Review' ? 'bg-blue-500' : 'bg-amber-500'
                        }`} />
                        {hz.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-400 font-medium">
                      <div className="flex items-center gap-1.5">
                        {hz.source && hz.source.includes('Internet') ? (
                          <Globe className="w-3 h-3 text-indigo-500 shrink-0" />
                        ) : (
                          <User className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate max-w-[140px]">{hz.citizen_name}</span>
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedHazard(hz);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 group-hover:bg-indigo-600 dark:group-hover:bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm border border-transparent dark:border-slate-700"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspector Modal / Drawer */}
      {selectedHazard && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-indigo-400">{selectedHazard.report_code}</span>
                  {selectedHazard.source && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1">
                      <Globe className="w-2.5 h-2.5" /> {selectedHazard.source}
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-white">{selectedHazard.hazard_type}</h3>
              </div>
              <button
                onClick={() => setSelectedHazard(null)}
                className="px-3 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold block">Location Landmark:</span>
                  <div className="font-bold text-white">{selectedHazard.location_name}</div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Lat: {selectedHazard.latitude.toFixed(5)}, Lng: {selectedHazard.longitude.toFixed(5)}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block">Reporter / Source Feed:</span>
                  <div className="text-slate-200">{selectedHazard.citizen_name}</div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block">Severity Rating:</span>
                  <span className="inline-block px-2.5 py-0.5 rounded-full font-bold bg-rose-950 text-rose-300 border border-rose-800 mt-1">
                    {selectedHazard.severity}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block">Description & Field Evidence:</span>
                  <p className="p-2.5 rounded-xl bg-slate-800/80 text-slate-300 border border-slate-700/80 leading-relaxed mt-1">
                    {selectedHazard.description}
                  </p>
                </div>

                {selectedHazard.authority_remark && (
                  <div>
                    <span className="text-slate-400 font-semibold block">Authority Action Remarks:</span>
                    <p className="p-2.5 rounded-xl bg-blue-950/50 text-blue-200 border border-blue-800/50 leading-relaxed mt-1">
                      {selectedHazard.authority_remark}
                    </p>
                  </div>
                )}
              </div>

              {/* Photo Evidence */}
              <div>
                <span className="text-slate-400 font-semibold text-xs block mb-2">Photo Evidence:</span>
                <img
                  src={selectedHazard.image_url || 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600'}
                  alt="Hazard Photo"
                  className="w-full h-48 rounded-xl object-cover border border-slate-800 shadow-md"
                />
              </div>

            </div>

            {/* Workflow Action Buttons */}
            <div className="pt-4 border-t border-slate-800 space-y-4">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Update Workflow Status & Add Dispatch Note
              </label>

              <textarea
                rows={2}
                value={remarkText}
                onChange={(e) => setRemarkText(e.target.value)}
                placeholder="Append authority dispatch remark (e.g. Crew assigned, signal unit replaced, patch work scheduled...)"
                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => handleApplyStatusUpdate('Submitted')}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selectedHazard.status === 'Submitted'
                      ? 'bg-amber-600 text-white border-amber-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                  }`}
                >
                  Submitted
                </button>

                <button
                  onClick={() => handleApplyStatusUpdate('Under Review')}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selectedHazard.status === 'Under Review'
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                  }`}
                >
                  Under Review
                </button>

                <button
                  onClick={() => handleApplyStatusUpdate('Action Taken')}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selectedHazard.status === 'Action Taken'
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                  }`}
                >
                  Action Taken
                </button>

                <button
                  onClick={() => handleApplyStatusUpdate('Resolved')}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selectedHazard.status === 'Resolved'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                  }`}
                >
                  Resolved
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

