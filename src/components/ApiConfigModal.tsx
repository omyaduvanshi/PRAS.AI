import React, { useState, useEffect } from 'react';
import { Shield, Key, CheckCircle, AlertTriangle, RefreshCw, X, Server, Database, Cloud, MapPin, Sparkles, Activity } from 'lucide-react';

interface ApiConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiConfigModal: React.FC<ApiConfigModalProps> = ({ isOpen, onClose }) => {
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<'CONNECTED' | 'NOT_CONFIGURED' | 'TESTING'>('TESTING');

  useEffect(() => {
    if (isOpen) {
      checkGeminiHealth();
    }
  }, [isOpen]);

  const checkGeminiHealth = async () => {
    setTestingGemini(true);
    setGeminiStatus('TESTING');
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        // Test Gemini explain endpoint
        const testRes = await fetch('/api/gemini-explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'Test health check',
            snapshot: { location_name: 'System Health Test' },
          }),
        });
        if (testRes.ok) {
          setGeminiStatus('CONNECTED');
        } else {
          setGeminiStatus('NOT_CONFIGURED');
        }
      } else {
        setGeminiStatus('NOT_CONFIGURED');
      }
    } catch {
      setGeminiStatus('NOT_CONFIGURED');
    } finally {
      setTestingGemini(false);
    }
  };

  if (!isOpen) return null;

  // Environment Variable Checks (Client side)
  const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env || {};
  const openWeatherKey = metaEnv.VITE_OPENWEATHER_API_KEY;
  const googleMapsKey = metaEnv.VITE_GOOGLE_MAPS_API_KEY;
  const firebaseKey = metaEnv.VITE_FIREBASE_API_KEY;
  const trafficKey = metaEnv.VITE_TRAFFIC_API_KEY;

  const isWeatherConfigured = Boolean(openWeatherKey && openWeatherKey !== 'MY_OPENWEATHER_API_KEY');
  const isGoogleMapsConfigured = Boolean(googleMapsKey && googleMapsKey !== 'MY_GOOGLE_MAPS_API_KEY');
  const isFirebaseConfigured = Boolean(firebaseKey && firebaseKey !== 'MY_FIREBASE_API_KEY');
  const isTrafficConfigured = Boolean(trafficKey && trafficKey !== 'MY_TRAFFIC_API_KEY');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">API & System Integration Status</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  ADMIN ONLY
                </span>
              </div>
              <p className="text-xs text-slate-400">
                PRAS Engine API key detection & live service connection diagnostics.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Grid */}
        <div className="space-y-3">
          
          {/* Gemini AI */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Gemini AI API Engine</span>
                  <span className="text-[10px] font-mono text-slate-400">GEMINI_API_KEY</span>
                </div>
                <p className="text-xs text-slate-400">
                  Powers server-side accident risk analysis, hazard image inspection & recommendations.
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              {testingGemini ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/20">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Testing...
                </span>
              ) : geminiStatus === 'CONNECTED' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Configured ✓
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/30">
                  <AlertTriangle className="w-3.5 h-3.5" /> Demo Mode / Fallback ⚠
                </span>
              )}
            </div>
          </div>

          {/* OpenWeather API */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Cloud className="w-5 h-5 text-blue-400 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">OpenWeather API</span>
                  <span className="text-[10px] font-mono text-slate-400">VITE_OPENWEATHER_API_KEY</span>
                </div>
                <p className="text-xs text-slate-400">
                  Live weather, precipitation, visibility, and 48-hour forecasts. (Open-Meteo fallback active)
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {isWeatherConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Configured ✓
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-500/10 text-blue-400 text-xs font-bold border border-blue-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Open-Meteo (Live) ✓
                </span>
              )}
            </div>
          </div>

          {/* Google Maps JavaScript API */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Google Maps / OpenStreetMap Layer</span>
                  <span className="text-[10px] font-mono text-slate-400">VITE_GOOGLE_MAPS_API_KEY</span>
                </div>
                <p className="text-xs text-slate-400">
                  Interactive GIS map tile layer, geocoding & route risk polyline overlay.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {isGoogleMapsConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Configured ✓
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Leaflet + OpenStreetMap ✓
                </span>
              )}
            </div>
          </div>

          {/* Firebase Authentication */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Key className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Firebase / Auth System</span>
                  <span className="text-[10px] font-mono text-slate-400">VITE_FIREBASE_API_KEY</span>
                </div>
                <p className="text-xs text-slate-400">
                  User role authentication & persistent local session authorization.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {isFirebaseConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Firebase Auth ✓
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-500/10 text-indigo-400 text-xs font-bold border border-indigo-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Demo Auth Active ✓
                </span>
              )}
            </div>
          </div>

          {/* Traffic Data Layer */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Real-Time Traffic Stream</span>
                  <span className="text-[10px] font-mono text-slate-400">VITE_TRAFFIC_API_KEY</span>
                </div>
                <p className="text-xs text-slate-400">
                  Live traffic speed & congestion density monitoring stream.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {isTrafficConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle className="w-3.5 h-3.5" /> Configured ✓
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/30">
                  <AlertTriangle className="w-3.5 h-3.5" /> Demo Simulation Mode ⚠
                </span>
              )}
            </div>
          </div>

        </div>

        {/* Environment Variable Guidance Notice */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
          <h4 className="font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
            <Server className="w-3.5 h-3.5" /> Environment Variable Setup Instructions
          </h4>
          <p className="text-slate-300 leading-relaxed">
            To configure live API production keys, add the following variables in your <code className="text-indigo-300 bg-slate-900 px-1.5 py-0.5 rounded">.env</code> or AI Studio Secrets settings:
          </p>
          <pre className="p-3 rounded-xl bg-slate-900 font-mono text-[11px] text-slate-300 overflow-x-auto border border-slate-800">
{`GEMINI_API_KEY="your-gemini-key"
VITE_OPENWEATHER_API_KEY="your-openweather-key"
VITE_GOOGLE_MAPS_API_KEY="your-google-maps-key"
VITE_FIREBASE_API_KEY="your-firebase-key"`}
          </pre>
          <p className="text-[10px] text-slate-500">
            Note: PRAS operates seamlessly with automatic fallback demo data when production keys are not present.
          </p>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            onClick={checkGeminiHealth}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testingGemini ? 'animate-spin' : ''}`} />
            Re-test System Endpoints
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md transition-all"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
