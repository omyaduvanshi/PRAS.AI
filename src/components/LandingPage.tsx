import React from 'react';
import { Shield, Navigation, AlertTriangle, BarChart3, ArrowRight, Zap, CheckCircle, CloudRain, Cpu, Eye, Lock, MapPin, Building2 } from 'lucide-react';

interface LandingPageProps {
  onNavigate: (view: 'citizen-prediction' | 'citizen-report' | 'authority' | 'government') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-12 pb-12">
      
      {/* Hero Section */}
      <section className="relative pt-10 pb-16 px-6 sm:px-10 bg-[#0F172A] text-white rounded-2xl border border-slate-700/80 shadow-lg overflow-hidden mt-2">
        
        {/* Subtle Ambient Background Gradients */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

        <div className="max-w-4xl mx-auto text-center space-y-5 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Hackathon MVP Version 2.0 • Predictive Road Safety Platform
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
            Predict Road Accidents <br className="hidden sm:inline" />
            <span className="text-amber-400">Before They Happen.</span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-300 leading-relaxed font-medium">
            PRAS converts historical accident blackspots, weather context, road surface conditions, and citizen-reported hazards into dynamic location/time risk scores — guiding drivers safely and empowering authorities to act proactively.
          </p>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => onNavigate('citizen-prediction')}
              className="flex items-center gap-2 px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-all shadow-md group"
            >
              <Navigation className="w-4 h-4" />
              Check Route Safety Risk
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('citizen-report')}
              className="flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase tracking-wider border border-slate-600 transition-all"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Report Road Hazard
            </button>
          </div>

          {/* Key Metric Counters */}
          <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto border-t border-slate-800">
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-center">
              <div className="text-2xl font-black text-white">0–100</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Dynamic Risk Index</div>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-center">
              <div className="text-2xl font-black text-amber-400">LOW / MED / HIGH</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Risk Bands</div>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-center">
              <div className="text-2xl font-black text-emerald-400">OpenRoute + Meteo</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Live API Sync</div>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-center">
              <div className="text-2xl font-black text-blue-400">Gemini AI Vision</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Hazard Detection</div>
            </div>
          </div>

        </div>
      </section>

      {/* 3 Core Role Entry Cards */}
      <section className="max-w-7xl mx-auto">
        <div className="text-center space-y-1 mb-8">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">System Capabilities</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Role-Based Safety Workflows
          </h2>
          <p className="text-xs text-slate-600 max-w-xl mx-auto">
            Select a persona to explore the end-to-end PRAS ecosystem designed for citizens, field officers, and transportation officials.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          
          {/* Citizen Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between group hover:border-slate-300 hover:shadow-md transition-all duration-300">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold border border-emerald-200">
                  <Navigation className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Citizen Portal
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Route Risk & Hazard Reporting</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Plan trips with predictive risk analysis, view safer alternative bypasses, and submit verified photo road hazards in under 30 seconds.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider text-[10px]">Predictive Routing</span>
              <button
                onClick={() => onNavigate('citizen-prediction')}
                className="p-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white transition-all shadow-sm group-hover:scale-105"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Authority Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between group hover:border-amber-300 hover:shadow-md transition-all duration-300">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold border border-amber-200">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Authority Portal
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Field Operations & Dispatch</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Inspect live citizen hazard reports, verify photographic evidence, assign field crews, update repair workflows, and generate official safety assessment audits.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider text-[10px]">Hazard Dispatch</span>
              <button
                onClick={() => onNavigate('authority')}
                className="p-2 rounded-xl bg-slate-900 hover:bg-amber-600 text-white transition-all shadow-sm group-hover:scale-105"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Government Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between group hover:border-slate-300 hover:shadow-md transition-all duration-300">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold border border-blue-200">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  Government Admin
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Macro Risk & Hotspot Analytics</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Monitor citywide crash blackspots, track accident trends, inspect corridor priorities, and calibrate prototype risk factor weights.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider text-[10px]">View Tracking</span>
              <button
                onClick={() => onNavigate('government')}
                className="p-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white transition-all shadow-sm group-hover:scale-105"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* How PRAS Works Pipeline */}
      <section className="max-w-7xl mx-auto">
        <div className="bg-[#0F172A] text-white p-6 sm:p-8 rounded-2xl border border-slate-700/80 shadow-md space-y-6">
          
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Risk Calculation Engine</p>
            <h2 className="text-2xl sm:text-3xl font-black">How the PRAS Predictive Model Operates</h2>
            <p className="text-xs text-slate-400">
              PRAS combines multi-source contextual signals into a single unified risk score.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-2">
              <div className="w-7 h-7 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs">
                1
              </div>
              <h4 className="font-bold text-xs text-white uppercase tracking-wider">Signal Ingestion</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Aggregates crash history, OpenRouteService route segments, live Open-Meteo weather, and citizen hazards.
              </p>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-2">
              <div className="w-7 h-7 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs">
                2
              </div>
              <h4 className="font-bold text-xs text-white uppercase tracking-wider">Risk Evaluation</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Calculates factor scores (0–100) using configurable weights for history, traffic, road surface, weather, and active hazards.
              </p>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-2">
              <div className="w-7 h-7 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs">
                3
              </div>
              <h4 className="font-bold text-xs text-white uppercase tracking-wider">Citizen Guidance</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Outputs LOW/MEDIUM/HIGH risk bands, factor breakdown lists, and recommends safer lower-risk alternative routes.
              </p>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-2">
              <div className="w-7 h-7 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs">
                4
              </div>
              <h4 className="font-bold text-xs text-white uppercase tracking-wider">Preventive Action</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Authorities resolve active hazards; governments identify high-risk corridors for infrastructure investment.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* Tech Architecture Stack */}
      <section className="max-w-7xl mx-auto text-center space-y-4">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Powered By Modern Architecture & Services
        </h3>
        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-slate-600">
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
            <Shield className="w-3.5 h-3.5 text-amber-600" /> Supabase PostgreSQL + Auth
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Leaflet + OpenStreetMap
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
            <Navigation className="w-3.5 h-3.5 text-blue-600" /> OpenRouteService API
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
            <CloudRain className="w-3.5 h-3.5 text-sky-600" /> Open-Meteo Weather API
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
            <Cpu className="w-3.5 h-3.5 text-purple-600" /> Gemini AI Hazard Vision
          </span>
        </div>
      </section>

    </div>
  );
};
