import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { PredictionRoute } from './components/PredictionRoute';
import { ReportHazard } from './components/ReportHazard';
import { AuthorityDashboard } from './components/AuthorityDashboard';
import { GovernmentDashboard } from './components/GovernmentDashboard';
import { TrafficCCTVMonitor } from './components/TrafficCCTVMonitor';
import { LoginModal } from './components/LoginModal';
import { LocationReportModal } from './components/LocationReportModal';
import { ApiConfigModal } from './components/ApiConfigModal';

import { DEMO_USERS, DEFAULT_RISK_CONFIG, INITIAL_ACCIDENT_RECORDS, INITIAL_HAZARD_REPORTS } from './data/demoData';
import {
  AccidentRecord,
  AdminLocationFilter,
  AppView,
  GlobalLocationState,
  HazardReport,
  LocationRiskReportData,
  ReportStatus,
  RiskConfig,
  UserProfile,
  UserRole,
  WeatherData,
} from './types/pras';
import { fetchLiveWeather, reverseGeocode } from './services/apiService';
import { getActiveUserSession, setActiveUserSession } from './services/authService';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    return getActiveUserSession() || DEMO_USERS[0];
  });
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Global Location State (Default: New Delhi, India)
  const [locationState, setLocationState] = useState<GlobalLocationState>({
    locationName: 'Connaught Place, New Delhi, India',
    selectedCoords: [28.6139, 77.2090],
    locationSource: 'Default India',
    isLiveGpsActive: false,
    gpsError: null,
  });

  // Real-time Live Weather State
  const [liveWeather, setLiveWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetchLiveWeather(locationState.selectedCoords[0], locationState.selectedCoords[1])
      .then((data) => {
        if (isMounted) setLiveWeather(data);
      })
      .catch((err) => console.warn('Global live weather fetch error:', err));

    return () => {
      isMounted = false;
    };
  }, [locationState.selectedCoords]);

  // Administrative Location Scope Filter
  const [adminFilter, setAdminFilter] = useState<AdminLocationFilter>({
    level: 'national',
    stateName: 'All India',
    cityName: 'All Cities',
    corridorName: 'All Corridors',
  });

  // Location Report Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isApiConfigModalOpen, setIsApiConfigModalOpen] = useState(false);

  // Dark Mode / Bright Mode State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('pras_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem('pras_theme', theme);
    } catch (e) {}
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const getReportData = (): LocationRiskReportData => {
    const activeCount = hazards.filter((h) => h.status !== 'Resolved').length;
    const targetName =
      adminFilter.level === 'national'
        ? adminFilter.stateName || 'All India'
        : adminFilter.level === 'state'
        ? adminFilter.stateName || 'State Jurisdiction'
        : adminFilter.level === 'city'
        ? adminFilter.cityName || locationState.locationName
        : adminFilter.corridorName || 'Highway Corridor';

    const currentWeatherText = liveWeather?.condition_text || (liveWeather?.condition ? `${liveWeather.condition} (${liveWeather.precipitation_mm > 0 ? `${liveWeather.precipitation_mm}mm rain` : 'Dry Road'})` : 'Clear Sky (Live Radar)');
    const currentTemp = liveWeather?.temperature_c ?? 28;

    return {
      reportId: `PRAS-GOV-${Math.floor(100000 + Math.random() * 900000)}`,
      generatedAt: new Date().toISOString(),
      locationName: targetName,
      latitude: locationState.selectedCoords[0],
      longitude: locationState.selectedCoords[1],
      riskScore: 68,
      riskLevel: 'HIGH',
      weatherCondition: currentWeatherText,
      temperatureC: currentTemp,
      trafficLevel: 'Heavy Corridor Flow',
      roadCondition: 'Moderate Friction (Potholes Present)',
      highRiskTimePeriod: '19:00 - 23:00 (Night Peak)',
      historicalAccidents2km: accidents.length,
      severeAccidents2km: accidents.filter((a) => a.severity === 'Severe' || a.severity === 'Fatal').length,
      forecast24h: { 
        riskScore: 72, 
        riskLevel: 'HIGH', 
        weather: liveWeather?.daily_forecast?.[1]?.condition || 'Light Rain / Fog' 
      },
      forecast48h: { 
        riskScore: 54, 
        riskLevel: 'MEDIUM', 
        weather: liveWeather?.daily_forecast?.[2]?.condition || 'Clear Sky' 
      },
      topRiskFactors: [
        { factor: 'Potholes & Road Surface Damage', score: 82, description: `${activeCount} active hazard reports submitted by citizens.` },
        { factor: 'Nighttime Visibility Constraints', score: 75, description: `Inadequate street lighting along major junction stretches. Optical visibility: ${liveWeather?.visibility_km ?? 10}km.` },
        { factor: 'High Traffic Volume', score: 64, description: 'Peak rush hour speed variance on primary expressways.' },
      ],
      aiRecommendations: [
        'Deploy immediate asphalt patch crews to high-frequency citizen pothole report clusters.',
        'Calibrate traffic signal timing at high-density intersections during 19:00 - 23:00 peak window.',
        'Install high-visibility reflective road studs & advance LED warning signs.',
      ],
      dataStatus: {
        gpsStatus: locationState.locationSource === 'GPS' ? 'LIVE' : locationState.locationSource === 'Default India' ? 'DEFAULT INDIA' : 'MANUAL',
        weatherStatus: liveWeather?.source || 'LIVE (WMO Radar / Open-Meteo)',
        trafficStatus: 'DEMO SIMULATION',
        accidentDataStatus: 'HISTORICAL DATASET',
        forecastStatus: 'MODEL PROJECTION',
      },
    };
  };

  // Persistent / Synchronized Application State
  const [hazards, setHazards] = useState<HazardReport[]>(() => {
    try {
      const saved = localStorage.getItem('pras_hazards');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Error reading stored hazards from localStorage:', e);
    }
    return INITIAL_HAZARD_REPORTS;
  });

  const [accidents, setAccidents] = useState<AccidentRecord[]>(INITIAL_ACCIDENT_RECORDS);
  const [riskConfig, setRiskConfig] = useState<RiskConfig>(DEFAULT_RISK_CONFIG);

  const handleResetToOfficialData = () => {
    setHazards(INITIAL_HAZARD_REPORTS);
    localStorage.setItem('pras_hazards', JSON.stringify(INITIAL_HAZARD_REPORTS));
  };

  // Automatically request and acquire live GPS location as the default on startup
  useEffect(() => {
    handleUseCurrentLocation();
  }, []);

  // Sync hazards to LocalStorage
  useEffect(() => {
    if (hazards && hazards.length > 0) {
      localStorage.setItem('pras_hazards', JSON.stringify(hazards));
    }
  }, [hazards]);

  // Central Geolocation Request Handler
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationState((prev) => ({
        ...prev,
        gpsError: 'Geolocation API is not supported by your browser.',
      }));
      return;
    }

    setLocationState((prev) => ({ ...prev, isLiveGpsActive: true, gpsError: null }));

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords: [number, number] = [position.coords.latitude, position.coords.longitude];
        const placeName = await reverseGeocode(coords[0], coords[1]);

        setLocationState({
          locationName: placeName,
          selectedCoords: coords,
          locationSource: 'GPS',
          isLiveGpsActive: true,
          gpsError: null,
        });
      },
      (error) => {
        let msg = 'Failed to acquire location.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location permission denied by user.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = 'Location position unavailable.';
        } else if (error.code === error.TIMEOUT) {
          msg = 'Location request timed out.';
        }

        setLocationState((prev) => ({
          ...prev,
          isLiveGpsActive: false,
          gpsError: msg,
        }));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  // Central Location Change Handler
  const handleLocationChange = (coords: [number, number], name: string, source: 'Search' | 'GPS' | 'Map Click') => {
    setLocationState({
      locationName: name,
      selectedCoords: coords,
      locationSource: source,
      isLiveGpsActive: false,
      gpsError: null,
    });
  };

  // Role Switching Helper
  const handleSwitchUserRole = (role: UserRole) => {
    const accounts = DEMO_USERS;
    const matched = accounts.find((u) => u.role === role) || accounts[0];
    setCurrentUser(matched);
    setActiveUserSession(matched);

    if (role === 'government') {
      setCurrentView('government');
    } else if (role === 'authority') {
      setCurrentView('authority');
    } else {
      setCurrentView('citizen-prediction');
    }
  };

  const handleLogout = () => {
    setActiveUserSession(null);
    setCurrentUser(null);
  };

  // Submit New Citizen Hazard
  const handleCreateHazard = (newHazardData: Omit<HazardReport, 'id' | 'created_at' | 'updated_at'>) => {
    const newHazard: HazardReport = {
      ...newHazardData,
      id: `hz-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setHazards((prev) => [newHazard, ...prev]);
  };

  // Update Hazard Status in Authority Dashboard
  const handleUpdateHazardStatus = (id: string, newStatus: ReportStatus, authorityRemark?: string) => {
    setHazards((prev) =>
      prev.map((h) => {
        if (h.id === id) {
          return {
            ...h,
            status: newStatus,
            authority_remark: authorityRemark !== undefined ? authorityRemark : h.authority_remark,
            updated_at: new Date().toISOString(),
          };
        }
        return h;
      })
    );
  };

  return (
    <div className={`min-h-screen font-sans antialiased flex flex-col justify-between selection:bg-amber-500 selection:text-slate-900 transition-colors duration-200 ${
      theme === 'dark' ? 'bg-[#090D16] text-slate-100 dark' : 'bg-[#F8FAFC] text-slate-900'
    }`}>
      
      {/* Top Navigation */}
      <div>
        <Navbar
          currentView={currentView}
          setCurrentView={setCurrentView}
          currentUser={currentUser}
          onOpenLogin={() => setIsLoginModalOpen(true)}
          onSwitchUserRole={handleSwitchUserRole}
          onLogout={handleLogout}
          locationState={locationState}
          onUseCurrentLocation={handleUseCurrentLocation}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {/* Main Content Area */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 w-full">
          {currentView === 'landing' && (
            <LandingPage
              onNavigate={(view) => setCurrentView(view)}
            />
          )}

          {currentView === 'citizen-prediction' && (
            <PredictionRoute
              hazards={hazards}
              accidents={accidents}
              riskConfig={riskConfig}
              onNavigateToReport={() => setCurrentView('citizen-report')}
              locationState={locationState}
              onLocationChange={handleLocationChange}
            />
          )}

          {currentView === 'citizen-report' && (
            <ReportHazard
              currentUser={currentUser}
              onSubmitHazard={handleCreateHazard}
              onBackToRoute={() => setCurrentView('citizen-prediction')}
              locationState={locationState}
            />
          )}

          {currentView === 'authority' && (
            <AuthorityDashboard
              currentUser={currentUser}
              hazards={hazards}
              onUpdateHazardStatus={handleUpdateHazardStatus}
              onResetHazards={handleResetToOfficialData}
              onSetHazards={setHazards}
              onAddHazards={(newItems) => {
                setHazards((prev) => {
                  const existingIds = new Set(prev.map((h) => h.id));
                  const filteredNew = newItems.filter((h) => !existingIds.has(h.id));
                  return [...filteredNew, ...prev];
                });
              }}
              locationState={locationState}
              onLocationChange={handleLocationChange}
              onUseCurrentLocation={handleUseCurrentLocation}
              onOpenReportModal={() => setIsReportModalOpen(true)}
            />
          )}

          {currentView === 'government' && (
            <GovernmentDashboard
              hazards={hazards}
              accidents={accidents}
              riskConfig={riskConfig}
              onUpdateRiskConfig={(newCfg) => setRiskConfig(newCfg)}
              locationState={locationState}
              onLocationChange={handleLocationChange}
              onUseCurrentLocation={handleUseCurrentLocation}
              adminFilter={adminFilter}
              onUpdateAdminFilter={setAdminFilter}
              onOpenReportModal={() => setIsReportModalOpen(true)}
              onOpenApiConfigModal={() => setIsApiConfigModalOpen(true)}
              onNavigateToCCTV={() => setCurrentView('cctv-monitor')}
            />
          )}

          {currentView === 'cctv-monitor' && (
            <TrafficCCTVMonitor
              onLogIncidentAsHazard={(newHz) => {
                handleCreateHazard({
                  report_code: `CCTV-DISP-${Math.floor(1000 + Math.random() * 9000)}`,
                  citizen_id: 'govt-itms-bot',
                  citizen_name: 'Govt ITMS Radar AI',
                  hazard_type: newHz.hazard_type || 'Debris / Obstruction',
                  location_name: newHz.location_name || 'Highway Corridor',
                  latitude: newHz.latitude || 28.6139,
                  longitude: newHz.longitude || 77.2090,
                  severity: newHz.severity || 'High',
                  description: newHz.description || 'CCTV Auto-Dispatch incident record',
                  status: 'Submitted',
                });
              }}
            />
          )}
        </main>
      </div>

      {/* Location Risk Assessment Modal */}
      <LocationReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportData={getReportData()}
        onRefresh={() => {}}
      />

      {/* API Config Modal */}
      <ApiConfigModal
        isOpen={isApiConfigModalOpen}
        onClose={() => setIsApiConfigModalOpen(false)}
      />

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        currentUser={currentUser}
        onLogout={handleLogout}
        onSelectUser={(user) => {
          setCurrentUser(user);
          setActiveUserSession(user);
          if (user.role === 'government') setCurrentView('government');
          else if (user.role === 'authority') setCurrentView('authority');
          else setCurrentView('citizen-prediction');
        }}
      />

      {/* Global Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 py-4 px-4 sm:px-6 text-[11px] font-medium transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>SUPABASE ENGINE: ONLINE</span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>RISK API: SYNCED</span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400 uppercase tracking-widest font-semibold text-[10px]">
            <span className="hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => setCurrentView('landing')}>Overview</span>
            <span>•</span>
            <span className="hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => setCurrentView('citizen-prediction')}>Citizen Portal</span>
            <span>•</span>
            <span className="hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => setCurrentView('authority')}>Authority Portal</span>
            <span>•</span>
            <span className="hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => setCurrentView('government')}>Government Admin</span>
          </div>
          <div className="text-slate-400 dark:text-slate-500 font-mono text-[10px] uppercase">
            HACKATHON MVP V2.0 • © PRAS PROJECT
          </div>
        </div>
      </footer>

    </div>
  );
}

