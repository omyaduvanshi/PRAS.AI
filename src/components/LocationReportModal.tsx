import React from 'react';
import { X, ShieldAlert, Download, RefreshCw, CheckCircle2, AlertTriangle, CloudRain, Car, AlertOctagon, Cpu, MapPin, Calendar, Clock, BarChart2 } from 'lucide-react';
import { LocationRiskReportData } from '../types/pras';

interface LocationReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: LocationRiskReportData | null;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export const LocationReportModal: React.FC<LocationReportModalProps> = ({
  isOpen,
  onClose,
  reportData,
  onRefresh,
  isRefreshing = false,
}) => {
  if (!isOpen || !reportData) return null;

  const handlePrint = () => {
    window.print();
  };

  const getRiskBadgeColor = (level: string) => {
    switch (level) {
      case 'VERY HIGH':
      case 'HIGH':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'MEDIUM':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default:
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative my-8 animate-in fade-in zoom-in duration-200">
        
        {/* Header Control Buttons */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-800 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {reportData.reportId}
                </span>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Generated: {new Date(reportData.generatedAt).toLocaleString()}
                </span>
              </div>
              <h2 className="text-xl font-black text-white mt-0.5">PRAS Location Risk Assessment Report</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all flex items-center gap-1.5 text-xs font-bold disabled:opacity-50"
              title="Refresh Report Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all flex items-center gap-1.5 shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Export PDF / Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Report Content Body */}
        <div className="mt-6 space-y-6 text-sm">
          
          {/* Location Summary Header Box */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className="md:col-span-2 space-y-1">
              <div className="text-xs text-slate-400 flex items-center gap-1 font-semibold">
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> Selected Location Target
              </div>
              <div className="text-lg font-bold text-white">{reportData.locationName}</div>
              <div className="text-xs font-mono text-slate-400">
                Lat: {reportData.latitude.toFixed(4)}° N, Lng: {reportData.longitude.toFixed(4)}° E
              </div>
            </div>

            <div className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center ${getRiskBadgeColor(reportData.riskLevel)}`}>
              <span className="text-[10px] font-bold uppercase tracking-widest block opacity-80">Composite Risk Score</span>
              <div className="text-3xl font-black">{reportData.riskScore} <span className="text-sm font-normal">/ 100</span></div>
              <span className="text-xs font-extrabold uppercase tracking-wider">{reportData.riskLevel} RISK ZONE</span>
            </div>
          </div>

          {/* Environmental Context Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <CloudRain className="w-3 h-3 text-blue-400" /> Weather
              </span>
              <div className="font-bold text-white text-xs sm:text-sm">{reportData.weatherCondition}</div>
              {reportData.temperatureC !== undefined && (
                <div className="text-[10px] text-slate-400">{reportData.temperatureC}°C ambient</div>
              )}
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Car className="w-3 h-3 text-amber-400" /> Traffic Level
              </span>
              <div className="font-bold text-white text-xs sm:text-sm">{reportData.trafficLevel}</div>
              <div className="text-[10px] text-slate-400">Live corridor estimate</div>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <AlertOctagon className="w-3 h-3 text-rose-400" /> Road Surface
              </span>
              <div className="font-bold text-white text-xs sm:text-sm">{reportData.roadCondition}</div>
              <div className="text-[10px] text-slate-400">Pavement friction state</div>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-purple-400" /> High-Risk Window
              </span>
              <div className="font-bold text-white text-xs sm:text-sm">{reportData.highRiskTimePeriod}</div>
              <div className="text-[10px] text-slate-400">Peak accident probability</div>
            </div>
          </div>

          {/* Historical Accidents & Forecast */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <BarChart2 className="w-4 h-4 text-amber-400" /> Historical Accident Density (2 km radius)
              </h4>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-400">Total Logged Incidents:</span>
                <span className="font-bold text-white text-sm">{reportData.historicalAccidents2km} crashes</span>
              </div>
              <div className="flex items-center justify-between text-xs border-t border-slate-800/80 pt-1.5">
                <span className="text-slate-400">Severe / Fatal Incidents:</span>
                <span className="font-bold text-rose-400 text-sm">{reportData.severeAccidents2km} critical</span>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-indigo-400" /> PRAS Model Risk Forecast
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-bold">24-Hour Horizon</span>
                  <span className="font-black text-amber-400">{reportData.forecast24h.riskScore} / 100</span>
                  <span className="text-[10px] text-slate-400 block">({reportData.forecast24h.riskLevel})</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-bold">48-Hour Horizon</span>
                  <span className="font-black text-amber-400">{reportData.forecast48h.riskScore} / 100</span>
                  <span className="text-[10px] text-slate-400 block">({reportData.forecast48h.riskLevel})</span>
                </div>
              </div>
            </div>

          </div>

          {/* Top Risk Factor Breakdown */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Primary Crash Vulnerability Drivers
            </h4>
            <div className="space-y-2">
              {reportData.topRiskFactors.map((rf, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 font-bold text-xs flex items-center justify-center shrink-0 border border-amber-500/20">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{rf.factor}</span>
                      <span className="text-xs font-mono font-bold text-amber-400">{rf.score}/100</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{rf.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Decision Support & Safety Recommendations */}
          <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-800/50 space-y-3">
            <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs uppercase tracking-wider">
              <Cpu className="w-4 h-4 text-indigo-400" /> PRAS AI Decision-Support Safety Protocols
            </div>
            <ul className="space-y-2 text-xs text-indigo-100">
              {reportData.aiRecommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Data Status & Integrity Checklist */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Data Status & Pipeline Integrity
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">GPS Signal:</span>
                <span className="font-mono font-bold text-emerald-400">{reportData.dataStatus.gpsStatus}</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Weather Feed:</span>
                <span className="font-mono font-bold text-blue-400">{reportData.dataStatus.weatherStatus}</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Traffic Engine:</span>
                <span className="font-mono font-bold text-amber-400">{reportData.dataStatus.trafficStatus}</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Crash Database:</span>
                <span className="font-mono font-bold text-purple-400">{reportData.dataStatus.accidentDataStatus}</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between col-span-2 sm:col-span-1">
                <span className="text-slate-400">Risk Model:</span>
                <span className="font-mono font-bold text-indigo-400">{reportData.dataStatus.forecastStatus}</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
