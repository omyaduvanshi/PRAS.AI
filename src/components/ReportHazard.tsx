import React, { useState, useEffect } from 'react';
import { AlertTriangle, MapPin, Upload, Sparkles, CheckCircle2, ShieldCheck, ArrowLeft, RefreshCw, Camera } from 'lucide-react';
import { GlobalLocationState, HazardReport, HazardSeverity, HazardType, UserProfile } from '../types/pras';
import { LeafletMap } from './LeafletMap';
import { analyzeHazardPhotoWithAI, reverseGeocode } from '../services/apiService';

interface ReportHazardProps {
  currentUser: UserProfile | null;
  onSubmitHazard: (hazard: Omit<HazardReport, 'id' | 'created_at' | 'updated_at'>) => void;
  onBackToRoute: () => void;
  locationState?: GlobalLocationState;
}

export const ReportHazard: React.FC<ReportHazardProps> = ({
  currentUser,
  onSubmitHazard,
  onBackToRoute,
  locationState,
}) => {
  const [hazardType, setHazardType] = useState<HazardType>('Pothole');
  const [severity, setSeverity] = useState<HazardSeverity>('High');
  const [locationName, setLocationName] = useState(locationState?.locationName || 'Connaught Place, New Delhi, India');
  const [coords, setCoords] = useState<[number, number]>(locationState?.selectedCoords || [28.6139, 77.2090]);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600');

  useEffect(() => {
    if (locationState) {
      setLocationName(locationState.locationName);
      setCoords(locationState.selectedCoords);
    }
  }, [locationState]);
  
  const [isScanningAI, setIsScanningAI] = useState(false);
  const [aiDetectedNote, setAiDetectedNote] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  // Handle Photo Upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImageUrl(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  // Run AI Analysis on Uploaded Image
  const handleRunAiInspection = async () => {
    if (!imageUrl) return;
    setIsScanningAI(true);
    setAiDetectedNote(null);

    try {
      const res = await analyzeHazardPhotoWithAI(imageUrl);
      if (res) {
        if (res.hazard_type) setHazardType(res.hazard_type as HazardType);
        if (res.severity) setSeverity(res.severity as HazardSeverity);
        if (res.description) setDescription(res.description);
        setAiDetectedNote(`Gemini AI Inspection: Identified ${res.hazard_type || 'hazard'} with ${res.severity || 'high'} severity.`);
      }
    } catch (err) {
      console.warn('AI hazard scan error:', err);
    } finally {
      setIsScanningAI(false);
    }
  };

  // Handle Form Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const code = `PRAS-HZ-2026-${randomSuffix}`;

    onSubmitHazard({
      report_code: code,
      citizen_id: currentUser?.id || 'usr-citizen-anon',
      citizen_name: currentUser?.name || 'Anonymous Citizen',
      hazard_type: hazardType,
      latitude: coords[0],
      longitude: coords[1],
      location_name: locationName,
      severity,
      description: description || 'Road hazard submitted via PRAS Citizen Portal.',
      image_url: imageUrl,
      status: 'Submitted',
    });

    setSubmittedCode(code);
  };

  if (submittedCode) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl text-center space-y-6 animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center border border-emerald-500/20">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Hazard Report Logged & Dispatched
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Unique Report Code:
          </h2>
          <div className="inline-block px-4 py-2 bg-slate-900 text-emerald-400 font-mono text-lg font-black rounded-xl border border-slate-800">
            {submittedCode}
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
          Your hazard report has been recorded in the civil safety ledger and is visible in the Authority Dashboard for inspection and dispatch.
        </p>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-3">
          <button
            onClick={onBackToRoute}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all shadow-md"
          >
            Return to Route Planning
          </button>
          <button
            onClick={() => {
              setSubmittedCode(null);
              setDescription('');
              setAiDetectedNote(null);
            }}
            className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 transition-all"
          >
            Report Another Hazard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToRoute}
          className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Prediction Route
        </button>

        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-bold">
          <AlertTriangle className="w-3.5 h-3.5" />
          Citizen Hazard Reporting Engine
        </div>
      </div>

      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
        
        <div>
          <h2 className="text-2xl font-black text-slate-900">Report Road Hazard or Blackspot</h2>
          <p className="text-xs text-slate-500">
            Submit road impairments to instantly update PRAS predictive risk scores and notify municipal maintenance authorities.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Hazard Type */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">
                Hazard Type *
              </label>
              <select
                value={hazardType}
                onChange={(e) => setHazardType(e.target.value as HazardType)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="Pothole">Pothole / Road Surface Crater</option>
                <option value="Broken Traffic Light">Broken Traffic Light / Signal Blackout</option>
                <option value="Flooding / Waterlogging">Flooding / Waterlogging</option>
                <option value="Blackspot / Poor Lighting">Blackspot / Burnt Out Streetlight</option>
                <option value="Oil Spill">Oil Spill / Slippery Chemical</option>
                <option value="Debris / Obstruction">Debris / Fallen Object</option>
                <option value="Sharp Curve Danger">Sharp Blind Curve Danger</option>
                <option value="Active Construction">Unmarked Active Construction</option>
              </select>
            </div>

            {/* Severity Level */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">
                Severity Rating *
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as HazardSeverity)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="Low">Low (Minor nuisance, shoulder impact)</option>
                <option value="Medium">Medium (Requires lane slowing)</option>
                <option value="High">High (Immediate crash hazard)</option>
                <option value="Critical">Critical (High crash frequency / extreme risk)</option>
              </select>
            </div>

          </div>

          {/* Location Name & Map Coordinate Selector */}
          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">
                Location Landmark / Street Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="e.g. Market St & 8th St Intersection"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <MapPin className="w-4 h-4 text-amber-600 absolute left-3 top-3" />
              </div>
            </div>

            {/* Map Picker */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                Select Exact Coordinates on Leaflet Map
              </label>
              <LeafletMap
                center={coords}
                selectableLocation={true}
                selectedCoords={coords}
                onMapClickLocation={async (lat, lng) => {
                  setCoords([lat, lng]);
                  const name = await reverseGeocode(lat, lng);
                  if (name) setLocationName(name);
                }}
                height="260px"
              />
              <div className="text-[10px] text-slate-500 mt-1">
                Selected GPS Coordinates: Lat <b>{coords[0].toFixed(4)}</b>, Lng <b>{coords[1].toFixed(4)}</b>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">
              Hazard Description & Risk Impact
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the hazard size, location relative to lanes, or traffic impact..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Image Evidence & Gemini AI Auto Inspection */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                  <Camera className="w-4 h-4 text-purple-600" />
                  Photo Evidence & Gemini AI Hazard Scanner
                </h4>
                <p className="text-[11px] text-slate-500">
                  Upload photo evidence. AI automatically inspects the image to extract hazard type and severity!
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunAiInspection}
                disabled={isScanningAI || !imageUrl}
                className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-sm flex items-center gap-2 uppercase tracking-wider"
              >
                {isScanningAI ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" /> : <Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                Scan Photo with Gemini AI
              </button>
            </div>

            {aiDetectedNote && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2 font-medium">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{aiDetectedNote}</span>
              </div>
            )}

            <div className="flex items-center gap-4">
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt="Hazard Preview"
                  className="w-24 h-24 rounded-lg object-cover border border-slate-300 shadow-sm"
                />
              )}

              <label className="cursor-pointer px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all flex items-center gap-2 uppercase tracking-wider">
                <Upload className="w-4 h-4" />
                Choose Photo File
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-5 h-5" />
            Submit Verified Hazard Report
          </button>

        </form>

      </div>

    </div>
  );
};
