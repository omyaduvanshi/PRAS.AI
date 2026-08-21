import React from 'react';
import { Shield, AlertTriangle, BarChart3, Navigation, User, LogIn, Sparkles, Activity, MapPin, Navigation2, LogOut, Sun, Moon, Video } from 'lucide-react';
import { AppView, GlobalLocationState, UserProfile, UserRole } from '../types/pras';

interface NavbarProps {
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  currentUser: UserProfile | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  onSwitchUserRole: (role: UserRole) => void;
  locationState: GlobalLocationState;
  onUseCurrentLocation: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  currentUser,
  onOpenLogin,
  onLogout,
  onSwitchUserRole,
  locationState,
  onUseCurrentLocation,
  theme = 'light',
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b border-slate-700/80 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => setCurrentView('landing')}>
            <div className="w-8 h-8 bg-amber-500 rounded flex items-center justify-center font-black text-slate-950 shadow-sm shrink-0">
              P
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  PRAS <span className="font-light text-slate-400 hidden lg:inline text-xs sm:text-sm">Predictive Road Accident Analytics</span>
                </h1>
                <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-mono">
                  INDIA
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Views - Clean Uppercase */}
          <nav className="hidden md:flex items-center gap-5 text-xs font-bold tracking-wider">
            <button
              onClick={() => setCurrentView('citizen-prediction')}
              className={`transition-colors uppercase py-1 ${
                currentView === 'citizen-prediction' || currentView === 'citizen-report'
                  ? 'text-white border-b-2 border-amber-500'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Citizen
            </button>

            <button
              onClick={() => setCurrentView('authority')}
              className={`transition-colors uppercase py-1 ${
                currentView === 'authority'
                  ? 'text-white border-b-2 border-amber-500'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Authority
            </button>

            <button
              onClick={() => setCurrentView('government')}
              className={`transition-colors uppercase py-1 ${
                currentView === 'government'
                  ? 'text-white border-b-2 border-amber-500'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Government Admin
            </button>

            <button
              onClick={() => setCurrentView('cctv-monitor')}
              className={`flex items-center gap-1.5 transition-colors uppercase py-1 ${
                currentView === 'cctv-monitor'
                  ? 'text-white border-b-2 border-amber-500'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-amber-400" />
              <span>Traffic CCTV</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </button>
          </nav>

          {/* Location Status Badge & User Controls */}
          <div className="flex items-center gap-3 shrink-0">
            
            {/* Global Selected Location Chip */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs shadow-inner">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <div className="flex flex-col text-left">
                <span className="text-[10px] text-slate-400 font-semibold truncate max-w-[140px] md:max-w-[180px]">
                  {locationState.locationName}
                </span>
                <span className={`text-[9px] font-bold uppercase tracking-wider ${
                  locationState.isLiveGpsActive ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  {locationState.isLiveGpsActive ? '● Current GPS Location' : '● India — Default Location'}
                </span>
              </div>
              <button
                onClick={onUseCurrentLocation}
                className="p-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 transition-all ml-1 shrink-0"
                title="Detect GPS Location"
              >
                <Navigation2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Role Switcher for Hackathon Demo */}
            <div className="hidden xl:flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => onSwitchUserRole('citizen')}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                  currentUser?.role === 'citizen'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Citizen
              </button>
              <button
                onClick={() => onSwitchUserRole('authority')}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                  currentUser?.role === 'authority'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Authority
              </button>
              <button
                onClick={() => onSwitchUserRole('government')}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                  currentUser?.role === 'government'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Admin
              </button>
            </div>

            {/* Bright / Dark Mode Switcher */}
            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/90 text-xs font-bold transition-all shadow-sm cursor-pointer hover:border-amber-500/50"
                title={theme === 'dark' ? 'Switch to Bright Mode (Light Theme)' : 'Switch to Dark Mode (Dark Theme)'}
                aria-label="Toggle Bright / Dark Mode"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline text-amber-300 text-[11px]">Bright</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="hidden sm:inline text-indigo-200 text-[11px]">Dark</span>
                  </>
                )}
              </button>
            )}

            {currentUser ? (
              <div className="flex items-center gap-2">
                <div
                  onClick={onOpenLogin}
                  className="flex items-center gap-2 cursor-pointer group p-1 rounded-xl hover:bg-slate-800/60 transition-all"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/50 text-indigo-300 font-black flex items-center justify-center text-xs group-hover:border-amber-400 group-hover:text-amber-400 transition-colors shrink-0">
                    {currentUser.name ? currentUser.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() : 'U'}
                  </div>
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors leading-tight">{currentUser.name}</p>
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-indigo-400">
                      {currentUser.role.toUpperCase()} PORTAL
                    </span>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 border border-slate-700 transition-all shrink-0"
                  title="Logout / Clear Session"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenLogin}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all uppercase tracking-wider shadow-md"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}

          </div>

        </div>
      </div>

      {/* Mobile Nav sub-bar */}
      <div className="md:hidden flex items-center justify-between bg-slate-950 py-2 border-t border-slate-800 px-3 text-[11px] font-bold uppercase tracking-wider">
        <div className="flex items-center gap-1.5 text-slate-300 text-[10px] truncate max-w-[160px]">
          <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
          <span className="truncate">{locationState.locationName}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
              title={theme === 'dark' ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-3 h-3 text-amber-400" /> : <Moon className="w-3 h-3 text-indigo-400" />}
            </button>
          )}
          <button
            onClick={() => setCurrentView('citizen-prediction')}
            className={`px-2 py-0.5 rounded ${
              currentView === 'citizen-prediction' || currentView === 'citizen-report'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'text-slate-400'
            }`}
          >
            Citizen
          </button>
          <button
            onClick={() => setCurrentView('authority')}
            className={`px-2 py-0.5 rounded ${currentView === 'authority' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400'}`}
          >
            Authority
          </button>
          <button
            onClick={() => setCurrentView('government')}
            className={`px-2 py-0.5 rounded ${currentView === 'government' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400'}`}
          >
            Admin
          </button>
          <button
            onClick={() => setCurrentView('cctv-monitor')}
            className={`px-2 py-0.5 rounded flex items-center gap-1 ${currentView === 'cctv-monitor' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400'}`}
          >
            <Video className="w-2.5 h-2.5 text-amber-400" />
            <span>CCTV</span>
          </button>
        </div>
      </div>
    </header>
  );
};

