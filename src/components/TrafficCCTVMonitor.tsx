import React, { useState, useEffect, useRef } from 'react';
import {
  Video,
  Camera,
  Layers,
  MapPin,
  AlertTriangle,
  Shield,
  Search,
  Filter,
  Maximize2,
  Minimize2,
  RefreshCw,
  Play,
  Pause,
  Sliders,
  Radio,
  Volume2,
  VolumeX,
  Plus,
  Compass,
  Car,
  Truck,
  Bike,
  Activity,
  Download,
  Share2,
  CheckCircle2,
  X,
  Globe,
  Grid3X3,
  LayoutGrid,
  Square,
  Sparkles,
  Zap,
  PhoneCall
} from 'lucide-react';
import { TrafficCCTVCamera, CCTVIncident, INITIAL_TRAFFIC_CAMERAS } from '../data/cctvData';
import { HazardReport, HazardType, HazardSeverity } from '../types/pras';
import { LeafletMap } from './LeafletMap';

interface TrafficCCTVMonitorProps {
  onLogIncidentAsHazard?: (hazard: Partial<HazardReport>) => void;
}

export const TrafficCCTVMonitor: React.FC<TrafficCCTVMonitorProps> = ({
  onLogIncidentAsHazard,
}) => {
  const [cameras, setCameras] = useState<TrafficCCTVCamera[]>(() => {
    try {
      const saved = localStorage.getItem('pras_traffic_cctv_registry');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_TRAFFIC_CAMERAS;
  });

  const [selectedCamId, setSelectedCamId] = useState<string>(cameras[0]?.id || 'cam-del-01');
  const [viewMode, setViewMode] = useState<'single' | 'quad' | 'wall' | 'map'>('single');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // AI Vision & Overlay States
  const [showAiOverlay, setShowAiOverlay] = useState<boolean>(true);
  const [isLiveTelemetryActive, setIsLiveTelemetryActive] = useState<boolean>(true);
  const [isAudioAlarmMuted, setIsAudioAlarmMuted] = useState<boolean>(true);
  const [isAutoPatrol, setIsAutoPatrol] = useState<boolean>(false);
  const [opticalZoom, setOpticalZoom] = useState<number>(1.0);
  const [ptzPan, setPtzPan] = useState<number>(0);
  const [ptzTilt, setPtzTilt] = useState<number>(0);
  
  // Custom Camera Stream Modal & Webcam
  const [showAddCamModal, setShowAddCamModal] = useState<boolean>(false);
  const [isWebcamActive, setIsWebcamActive] = useState<boolean>(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [snapshotSuccessMsg, setSnapshotSuccessMsg] = useState<string | null>(null);
  const [dispatchSuccessMsg, setDispatchSuccessMsg] = useState<string | null>(null);

  // New Camera Form State
  const [newCamCode, setNewCamCode] = useState('');
  const [newCamName, setNewCamName] = useState('');
  const [newCamCorridor, setNewCamCorridor] = useState('');
  const [newCamCity, setNewCamCity] = useState('New Delhi');
  const [newCamState, setNewCamState] = useState('Delhi');
  const [newCamUrl, setNewCamUrl] = useState('');

  // Refs for video & canvas
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Save cameras to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pras_traffic_cctv_registry', JSON.stringify(cameras));
    } catch (e) {}
  }, [cameras]);

  const selectedCam = cameras.find((c) => c.id === selectedCamId) || cameras[0];

  // Web Audio Synth for Siren Alert
  const playSirenAlert = () => {
    if (isAudioAlarmMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.3);
      osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.6);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) {}
  };

  // Setup Webcam Stream
  const handleToggleWebcam = async () => {
    if (isWebcamActive) {
      // Stop webcam
      if (webcamVideoRef.current && webcamVideoRef.current.srcObject) {
        const stream = webcamVideoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
        webcamVideoRef.current.srcObject = null;
      }
      setIsWebcamActive(false);
      return;
    }

    try {
      setWebcamError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      if (webcamVideoRef.current) {
        webcamVideoRef.current.srcObject = stream;
        webcamVideoRef.current.play();
      }

      // Add or update webcam camera in list
      const webcamCamId = 'cam-local-webcam';
      const existingWebcam = cameras.find((c) => c.id === webcamCamId);
      if (!existingWebcam) {
        const localCam: TrafficCCTVCamera = {
          id: webcamCamId,
          code: 'LOCAL-TEST-SURVEILLANCE-01',
          name: 'Direct Live Camera Feed (Device Node)',
          corridor: 'Local Traffic Control Station',
          city: 'Connected Device',
          state: 'Govt Field Node',
          latitude: 28.6139,
          longitude: 77.2090,
          status: 'ONLINE',
          resolution: 'HD 720p 30fps',
          fps: 30,
          bitrate: '4.5 Mbps',
          streamType: 'webcam',
          direction: '360 PTZ Junction',
          laneCount: 4,
          currentSpeedKmH: 42,
          speedLimitKmH: 50,
          congestionLevel: 'Moderate',
          vehicleCount: { cars: 18, trucks: 2, bikes: 24, buses: 3 },
          detectedIncidents: [],
          ptzCoordinates: { pan: 0, tilt: 0, zoom: 1 },
          lastHeartbeat: 'Live Connected',
          jurisdictionAgency: 'Authorized Field Terminal Node',
          ipAddress: '127.0.0.1 (Local Link)',
          poleId: 'TERMINAL-NODE-01',
        };
        setCameras((prev) => [localCam, ...prev]);
      }
      setSelectedCamId(webcamCamId);
      setIsWebcamActive(true);
    } catch (err: unknown) {
      console.error('Webcam access failed', err);
      setWebcamError('Unable to access device camera. Please check camera permissions in your browser.');
    }
  };

  // Add Custom CCTV Feed
  const handleAddCustomCam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCamName.trim()) return;

    const newCam: TrafficCCTVCamera = {
      id: `cam-custom-${Date.now()}`,
      code: newCamCode.trim() || `ITMS-CUSTOM-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newCamName.trim(),
      corridor: newCamCorridor.trim() || 'State Highway / Urban Corridor',
      city: newCamCity,
      state: newCamState,
      latitude: 28.6139 + (Math.random() - 0.5) * 4,
      longitude: 77.2090 + (Math.random() - 0.5) * 4,
      status: 'ONLINE',
      resolution: '1080p 30fps',
      fps: 30,
      bitrate: '5.6 Mbps',
      streamType: 'custom-stream',
      videoUrl: newCamUrl.trim() || 'https://assets.mixkit.co/videos/preview/mixkit-traffic-at-a-busy-intersection-4009-large.mp4',
      direction: 'Bidirectional',
      laneCount: 6,
      currentSpeedKmH: 54,
      speedLimitKmH: 60,
      congestionLevel: 'Moderate',
      vehicleCount: { cars: 35, trucks: 6, bikes: 40, buses: 5 },
      detectedIncidents: [],
      ptzCoordinates: { pan: 0, tilt: 0, zoom: 1 },
      lastHeartbeat: 'Real-time (Active)',
      jurisdictionAgency: `${newCamState} Police Traffic Management System`,
      ipAddress: `10.${Math.floor(100 + Math.random() * 150)}.${Math.floor(10 + Math.random() * 80)}.${Math.floor(100 + Math.random() * 899)}`,
      poleId: `POLE-${newCamCity.substring(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`,
    };

    setCameras((prev) => [newCam, ...prev]);
    setSelectedCamId(newCam.id);
    setShowAddCamModal(false);
    setNewCamName('');
    setNewCamCode('');
    setNewCamCorridor('');
    setNewCamUrl('');
  };

  // AI Canvas HUD Animation
  useEffect(() => {
    if (!showAiOverlay || viewMode !== 'single') return;

    const canvas = canvasOverlayRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let step = 0;

    const drawAiHud = () => {
      step += 0.03;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      // Draw Grid / Optical Center Reticle
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);

      // Center crosshair
      ctx.beginPath();
      ctx.moveTo(w / 2 - 24, h / 2);
      ctx.lineTo(w / 2 + 24, h / 2);
      ctx.moveTo(w / 2, h / 2 - 24);
      ctx.lineTo(w / 2, h / 2 + 24);
      ctx.stroke();

      // Corner target brackets
      const bracketSize = 20;
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2;

      // Top-Left
      ctx.beginPath();
      ctx.moveTo(20, 20 + bracketSize);
      ctx.lineTo(20, 20);
      ctx.lineTo(20 + bracketSize, 20);
      ctx.stroke();

      // Top-Right
      ctx.beginPath();
      ctx.moveTo(w - 20 - bracketSize, 20);
      ctx.lineTo(w - 20, 20);
      ctx.lineTo(w - 20, 20 + bracketSize);
      ctx.stroke();

      // Bottom-Left
      ctx.beginPath();
      ctx.moveTo(20, h - 20 - bracketSize);
      ctx.lineTo(20, h - 20);
      ctx.lineTo(20 + bracketSize, h - 20);
      ctx.stroke();

      // Bottom-Right
      ctx.beginPath();
      ctx.moveTo(w - 20 - bracketSize, h - 20);
      ctx.lineTo(w - 20, h - 20);
      ctx.lineTo(w - 20, h - 20 - bracketSize);
      ctx.stroke();

      // Simulated AI Tracked Vehicle Bounding Boxes
      const box1X = (w * 0.28 + Math.sin(step * 1.2) * 20) % w;
      const box1Y = h * 0.45 + Math.cos(step * 0.8) * 15;
      
      const box2X = (w * 0.55 + Math.cos(step * 1.1) * 25) % w;
      const box2Y = h * 0.52 + Math.sin(step * 0.9) * 10;

      const box3X = (w * 0.75 + Math.sin(step * 1.5) * 15) % w;
      const box3Y = h * 0.62 + Math.cos(step * 1.3) * 12;

      // Box 1 - Car
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(box1X, box1Y, 70, 48);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.85)';
      ctx.fillRect(box1X, box1Y - 16, 70, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('CAR #104 | 48kmh', box1X + 3, box1Y - 4);

      // Box 2 - Heavy Vehicle / Truck
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(box2X, box2Y, 95, 70);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.fillRect(box2X, box2Y - 16, 95, 16);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('TRUCK #88 | 38kmh', box2X + 3, box2Y - 4);

      // Box 3 - Incident or High Speed Alert
      if (selectedCam.detectedIncidents.length > 0) {
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2;
        ctx.strokeRect(box3X, box3Y, 65, 45);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
        ctx.fillRect(box3X, box3Y - 16, 65, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('ALERT | SPEED', box3X + 2, box3Y - 4);
      }

      animId = requestAnimationFrame(drawAiHud);
    };

    drawAiHud();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [showAiOverlay, viewMode, selectedCam]);

  // Capture High-Res Snapshot
  const handleTakeSnapshot = () => {
    try {
      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = 1280;
      snapCanvas.height = 720;
      const ctx = snapCanvas.getContext('2d');
      if (!ctx) return;

      // Draw background
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, 1280, 720);

      // If video exists, draw current frame
      if (isWebcamActive && webcamVideoRef.current) {
        ctx.drawImage(webcamVideoRef.current, 0, 0, 1280, 720);
      } else if (videoRef.current) {
        ctx.drawImage(videoRef.current, 0, 0, 1280, 720);
      }

      // Draw Government Watermark & Telemetry Banner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(0, 640, 1280, 80);

      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`GOVT OF INDIA — ITMS TRAFFIC SURVEILLANCE EVIDENCE LOG`, 25, 670);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '14px monospace';
      ctx.fillText(`CAM CODE: ${selectedCam.code} | POLE: ${selectedCam.poleId} | LOC: ${selectedCam.name}`, 25, 695);
      ctx.fillText(`TIMESTAMP: ${new Date().toISOString()} | GPS: ${selectedCam.latitude.toFixed(4)}°N, ${selectedCam.longitude.toFixed(4)}°E`, 25, 715);

      const dataUrl = snapCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `CCTV_${selectedCam.code}_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();

      setSnapshotSuccessMsg(`High-Res Evidence Snapshot exported for ${selectedCam.code}!`);
      setTimeout(() => setSnapshotSuccessMsg(null), 4000);
    } catch (e) {
      console.error('Snapshot failed', e);
    }
  };

  // 1-Click Dispatch & Hazard Logger
  const handleDispatchIncident = (inc: CCTVIncident) => {
    playSirenAlert();

    const hazardTypeMap: Record<string, HazardType> = {
      'Speed Violation': 'Blackspot / Poor Lighting',
      'Stationary Vehicle': 'Debris / Obstruction',
      'Wrong Way': 'Sharp Curve Danger',
      'Severe Congestion': 'Active Construction',
      'Pothole / Hazard': 'Pothole',
      'Accident Alert': 'Blackspot / Poor Lighting',
    };

    const newHazard: Partial<HazardReport> = {
      hazard_type: hazardTypeMap[inc.type] || 'Debris / Obstruction',
      location_name: `${selectedCam.name} (${selectedCam.corridor})`,
      latitude: selectedCam.latitude,
      longitude: selectedCam.longitude,
      severity: inc.severity,
      description: `[ITMS CCTV AUTO-DISPATCH] Incident flagged by camera ${selectedCam.code}. Type: ${inc.type}. Details: ${inc.description}. Vehicle Plate: ${inc.vehiclePlate || 'N/A'}. Confidence: ${(inc.confidence * 100).toFixed(0)}%.`,
      status: 'Submitted',
    };

    if (onLogIncidentAsHazard) {
      onLogIncidentAsHazard(newHazard);
    }

    setDispatchSuccessMsg(`Emergency Highway Patrol & Hazard Dispatch dispatched for ${inc.type} on ${selectedCam.name}!`);
    setTimeout(() => setDispatchSuccessMsg(null), 5000);
  };

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Filtered Cameras
  const filteredCameras = cameras.filter((cam) => {
    const matchesState = selectedState === 'All' || cam.state === selectedState;
    const matchesStatus = selectedStatus === 'All' || cam.status === selectedStatus;
    const matchesSearch =
      searchQuery === '' ||
      cam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cam.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cam.corridor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cam.city.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesState && matchesStatus && matchesSearch;
  });

  const availableStates = ['All', ...Array.from(new Set(cameras.map((c) => c.state)))];

  return (
    <div ref={containerRef} className="space-y-6">
      
      {/* Top Banner & Command Bar */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-800">
                GOVERNMENT INTEGRATED TRAFFIC MANAGEMENT SYSTEM (ITMS)
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                • 24/7 CCTV SURVEILLANCE & AI RADAR
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <Video className="w-6 h-6 text-amber-400" />
              National Highway & Urban Traffic CCTV Monitor
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-3xl">
              Access real-time optical streams, high-speed radar sensors, and automated vehicle violation AI across Ministry of Road Transport (MoRTH), State Police, and Smart City traffic grids.
            </p>
          </div>

          {/* Quick Command Actions */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Connect Local Camera / Device Webcam */}
            <button
              onClick={handleToggleWebcam}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer ${
                isWebcamActive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border border-rose-400'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400'
              }`}
              title="Test or broadcast your physical device camera as a live Government CCTV field node"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isWebcamActive ? 'Disconnect Webcam' : 'Connect Live Webcam'}</span>
            </button>

            {/* Add Custom IP / RTSP / Video Stream */}
            <button
              onClick={() => setShowAddCamModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all shadow-sm cursor-pointer"
              title="Add custom IP camera, RTSP feed, or DOT stream URL"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Add Camera Feed</span>
            </button>

            {/* Siren Alert Sound Toggle */}
            <button
              onClick={() => {
                setIsAudioAlarmMuted(!isAudioAlarmMuted);
                if (isAudioAlarmMuted) playSirenAlert();
              }}
              className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                isAudioAlarmMuted
                  ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
              }`}
              title={isAudioAlarmMuted ? 'Unmute Emergency Siren Alert Audio' : 'Mute Siren Alert Audio'}
            >
              {isAudioAlarmMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 animate-bounce" />}
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer"
              title="Toggle Fullscreen Surveillance Wall"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Notifications / Alerts Banner */}
        {snapshotSuccessMsg && (
          <div className="mt-3 p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-200 text-xs font-semibold flex items-center justify-between animate-fade-in">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {snapshotSuccessMsg}
            </span>
            <button onClick={() => setSnapshotSuccessMsg(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {dispatchSuccessMsg && (
          <div className="mt-3 p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-200 text-xs font-semibold flex items-center justify-between animate-fade-in">
            <span className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
              {dispatchSuccessMsg}
            </span>
            <button onClick={() => setDispatchSuccessMsg(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {webcamError && (
          <div className="mt-3 p-2.5 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-200 text-xs font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              {webcamError}
            </span>
            <button onClick={() => setWebcamError(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
      </div>

      {/* Grid Layout Switcher & Quick Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        
        {/* Left: View Mode Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1">Layout:</span>
          
          <button
            onClick={() => setViewMode('single')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
              viewMode === 'single'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>Focus (1x1)</span>
          </button>

          <button
            onClick={() => setViewMode('quad')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
              viewMode === 'quad'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Quad (2x2)</span>
          </button>

          <button
            onClick={() => setViewMode('wall')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
              viewMode === 'wall'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Command Wall (3x3)</span>
          </button>

          <button
            onClick={() => setViewMode('map')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
              viewMode === 'map'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>GIS Map Grid</span>
          </button>
        </div>

        {/* Right: Telemetry Toggles */}
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showAiOverlay}
              onChange={(e) => setShowAiOverlay(e.target.checked)}
              className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400"
            />
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>AI Bounding Box HUD</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isLiveTelemetryActive}
              onChange={(e) => setIsLiveTelemetryActive(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-400"
            />
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
            <span>Live Radar Telemetry</span>
          </label>
        </div>
      </div>

      {/* Main Monitoring Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 8 Cols: Video Stream / Multi-Grid Display */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* VIEW MODE 1: SINGLE CAMERA FOCUS */}
          {viewMode === 'single' && (
            <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden relative">
              
              {/* OSD Top Bar */}
              <div className="bg-slate-900/90 backdrop-blur-md px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 z-20 relative text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    selectedCam.status === 'ALERT' ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'
                  }`}></span>
                  <span className="font-mono font-black text-amber-400 tracking-wider">
                    {selectedCam.code}
                  </span>
                  <span className="text-slate-400 font-semibold truncate max-w-[220px]">
                    {selectedCam.name}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300">
                  <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-emerald-400 font-bold">
                    {selectedCam.resolution}
                  </span>
                  <span>{selectedCam.fps} FPS</span>
                  <span className="text-slate-400">{selectedCam.bitrate}</span>
                  <span className="text-amber-400 font-bold">PTZ: {opticalZoom.toFixed(1)}x</span>
                </div>
              </div>

              {/* Video Player & Canvas HUD Overlay Area */}
              <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center overflow-hidden">
                
                {/* Webcam Stream Element */}
                {selectedCam.streamType === 'webcam' ? (
                  <video
                    ref={webcamVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    style={{
                      transform: `scale(${opticalZoom}) translate(${ptzPan}px, ${ptzTilt}px)`,
                      transition: 'transform 0.2s ease',
                    }}
                  />
                ) : (
                  /* Video Stream Loop Element */
                  <video
                    ref={videoRef}
                    key={selectedCam.id}
                    src={selectedCam.videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                    style={{
                      transform: `scale(${opticalZoom}) translate(${ptzPan}px, ${ptzTilt}px)`,
                      transition: 'transform 0.2s ease',
                    }}
                  />
                )}

                {/* AI Canvas HUD Overlay */}
                {showAiOverlay && (
                  <canvas
                    ref={canvasOverlayRef}
                    width={800}
                    height={450}
                    className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  />
                )}

                {/* Live Running Timecode & GPS OSD Watermark */}
                <div className="absolute top-4 left-4 z-20 font-mono text-[11px] bg-slate-950/80 backdrop-blur-sm border border-slate-800 text-white px-2.5 py-1.5 rounded-lg space-y-0.5">
                  <div className="text-amber-400 font-bold flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-rose-500 animate-pulse" />
                    LIVE FEED • {selectedCam.poleId}
                  </div>
                  <div className="text-slate-300">{new Date().toLocaleTimeString()} • {selectedCam.jurisdictionAgency}</div>
                  <div className="text-[10px] text-slate-400">GPS: {selectedCam.latitude.toFixed(4)}°N, {selectedCam.longitude.toFixed(4)}°E</div>
                </div>

                {/* Critical Incident Badge on Video if flagged */}
                {selectedCam.detectedIncidents.length > 0 && (
                  <div className="absolute top-4 right-4 z-20 bg-rose-950/90 backdrop-blur-sm border border-rose-600 text-white px-3 py-2 rounded-xl shadow-lg animate-pulse max-w-xs">
                    <div className="flex items-center gap-1.5 text-rose-400 font-black text-xs uppercase tracking-wider">
                      <AlertTriangle className="w-4 h-4" />
                      {selectedCam.detectedIncidents[0].type}
                    </div>
                    <p className="text-[11px] text-rose-200 mt-0.5">
                      {selectedCam.detectedIncidents[0].description}
                    </p>
                    <button
                      onClick={() => handleDispatchIncident(selectedCam.detectedIncidents[0])}
                      className="mt-1.5 w-full py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] uppercase rounded-lg transition-all"
                    >
                      1-Click Dispatch Patrol
                    </button>
                  </div>
                )}
              </div>

              {/* Interactive PTZ & Camera Controls Bar */}
              <div className="bg-slate-900 p-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
                
                {/* Optical Zoom Controls */}
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Optical Zoom:</span>
                  <button
                    onClick={() => setOpticalZoom((z) => Math.max(1, z - 0.5))}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer border border-slate-700"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-amber-400 w-12 text-center">{opticalZoom.toFixed(1)}x</span>
                  <button
                    onClick={() => setOpticalZoom((z) => Math.min(4, z + 0.5))}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer border border-slate-700"
                  >
                    +
                  </button>
                  <button
                    onClick={() => {
                      setOpticalZoom(1);
                      setPtzPan(0);
                      setPtzTilt(0);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-700 ml-1"
                  >
                    Reset
                  </button>
                </div>

                {/* Pan / Tilt Adjuster */}
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-400 uppercase tracking-widest text-[10px] mr-1">PTZ Pan:</span>
                  <button
                    onClick={() => setPtzPan((p) => p - 20)}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 text-[10px] font-bold"
                  >
                    ◀ Left
                  </button>
                  <button
                    onClick={() => setPtzTilt((t) => t - 15)}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 text-[10px] font-bold"
                  >
                    ▲ Up
                  </button>
                  <button
                    onClick={() => setPtzTilt((t) => t + 15)}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 text-[10px] font-bold"
                  >
                    ▼ Down
                  </button>
                  <button
                    onClick={() => setPtzPan((p) => p + 20)}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 text-[10px] font-bold"
                  >
                    Right ▶
                  </button>
                </div>

                {/* Snapshot & Export */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTakeSnapshot}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md cursor-pointer"
                    title="Capture high-resolution timestamped evidence snapshot"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Capture Snapshot</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW MODE 2: QUAD VIEW (2x2) */}
          {viewMode === 'quad' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {cameras.slice(0, 4).map((cam) => (
                <div
                  key={cam.id}
                  onClick={() => {
                    setSelectedCamId(cam.id);
                    setViewMode('single');
                  }}
                  className={`bg-slate-950 rounded-xl border overflow-hidden relative cursor-pointer group transition-all ${
                    selectedCamId === cam.id ? 'border-amber-500 ring-2 ring-amber-500/40' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="relative aspect-video bg-slate-900">
                    <video
                      src={cam.videoUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-transparent transition-colors"></div>

                    <div className="absolute top-2 left-2 z-10 font-mono text-[10px] bg-slate-950/80 text-white px-2 py-0.5 rounded">
                      <span className="text-amber-400 font-bold">{cam.code}</span>
                    </div>

                    {cam.detectedIncidents.length > 0 && (
                      <span className="absolute top-2 right-2 z-10 px-1.5 py-0.5 bg-rose-600 text-white font-bold text-[9px] rounded uppercase animate-pulse">
                        {cam.detectedIncidents[0].type}
                      </span>
                    )}

                    <div className="absolute bottom-2 left-2 right-2 z-10 flex items-center justify-between text-[10px] text-white bg-slate-950/80 px-2 py-1 rounded">
                      <span className="truncate max-w-[150px]">{cam.name}</span>
                      <span className="font-mono text-emerald-400 font-bold">{cam.currentSpeedKmH} km/h</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* VIEW MODE 3: COMMAND WALL (3x3) */}
          {viewMode === 'wall' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {cameras.slice(0, 9).map((cam) => (
                <div
                  key={cam.id}
                  onClick={() => {
                    setSelectedCamId(cam.id);
                    setViewMode('single');
                  }}
                  className={`bg-slate-950 rounded-xl border overflow-hidden relative cursor-pointer group transition-all ${
                    selectedCamId === cam.id ? 'border-amber-500 ring-2 ring-amber-500/40' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="relative aspect-video bg-slate-900">
                    <video
                      src={cam.videoUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1.5 left-1.5 z-10 font-mono text-[9px] bg-slate-950/80 text-amber-400 font-bold px-1.5 py-0.5 rounded">
                      {cam.code}
                    </div>
                    <div className="absolute bottom-1 left-1 right-1 z-10 text-[9px] text-white bg-slate-950/80 px-1.5 py-0.5 rounded truncate">
                      {cam.name}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* VIEW MODE 4: GIS MAP VIEW */}
          {viewMode === 'map' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-500" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    National Highway GIS CCTV Network
                  </h4>
                </div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {cameras.length} Government Optical Nodes Mapped
                </span>
              </div>

              <LeafletMap
                center={[selectedCam.latitude, selectedCam.longitude]}
                zoom={11}
                height="450px"
                hazards={[]}
                accidents={[]}
                onSelectLocation={(lat, lng) => {
                  // Find closest camera
                  const closest = cameras.reduce((prev, curr) => {
                    const distPrev = Math.hypot(prev.latitude - lat, prev.longitude - lng);
                    const distCurr = Math.hypot(curr.latitude - lat, curr.longitude - lng);
                    return distCurr < distPrev ? curr : prev;
                  }, cameras[0]);
                  if (closest) setSelectedCamId(closest.id);
                }}
              />
            </div>
          )}

          {/* Live Radar & Vehicle Count Analytics Panel */}
          {isLiveTelemetryActive && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 text-center">
                <div className="flex items-center justify-center gap-1.5 text-indigo-500 text-xs font-bold mb-1">
                  <Car className="w-4 h-4" /> Cars
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedCam.vehicleCount.cars}
                </div>
                <div className="text-[10px] text-slate-400">Tracked in frame</div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 text-center">
                <div className="flex items-center justify-center gap-1.5 text-blue-500 text-xs font-bold mb-1">
                  <Truck className="w-4 h-4" /> Trucks & Heavy
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedCam.vehicleCount.trucks}
                </div>
                <div className="text-[10px] text-slate-400">Commercial freight</div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 text-center">
                <div className="flex items-center justify-center gap-1.5 text-amber-500 text-xs font-bold mb-1">
                  <Bike className="w-4 h-4" /> 2-Wheelers
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedCam.vehicleCount.bikes}
                </div>
                <div className="text-[10px] text-slate-400">High-vulnerability</div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 text-center">
                <div className="flex items-center justify-center gap-1.5 text-emerald-500 text-xs font-bold mb-1">
                  <Activity className="w-4 h-4" /> Speed Radar
                </div>
                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {selectedCam.currentSpeedKmH} <span className="text-xs font-bold text-slate-400">km/h</span>
                </div>
                <div className="text-[10px] text-slate-400">Limit: {selectedCam.speedLimitKmH} km/h</div>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Camera Directory & AI Incident Log */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-amber-500" />
                CCTV Network Directory
              </h4>
              <span className="text-[10px] font-bold text-slate-400">
                {filteredCameras.length} of {cameras.length} Active
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search camera code, junction, corridor..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* State Filter */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">State:</span>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                {availableStates.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Camera List */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col max-h-[460px]">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Traffic Surveillance Nodes</span>
              <span>Status</span>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-1">
              {filteredCameras.map((cam) => {
                const isSelected = cam.id === selectedCamId;
                return (
                  <div
                    key={cam.id}
                    onClick={() => {
                      setSelectedCamId(cam.id);
                      setViewMode('single');
                    }}
                    className={`p-2.5 rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-xs text-slate-900 dark:text-white">
                            {cam.code}
                          </span>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {cam.city}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 line-clamp-1 mt-0.5">
                          {cam.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                          {cam.corridor}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                          cam.status === 'ALERT'
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 animate-pulse'
                            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300'
                        }`}>
                          {cam.status}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                          {cam.currentSpeedKmH} km/h
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real-time AI Incidents Ticker */}
          <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                Live Incident Dispatch Queue
              </h4>
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            </div>

            <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
              {cameras.flatMap((c) => c.detectedIncidents.map((inc) => ({ ...inc, camName: c.name, camCode: c.code, cam: c }))).length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs font-semibold">
                  No active critical traffic incidents detected.
                </div>
              ) : (
                cameras.flatMap((c) => c.detectedIncidents.map((inc) => ({ ...inc, camName: c.name, camCode: c.code, cam: c }))).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <Zap className="w-3 h-3" /> {item.type}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400">{item.timestamp}</span>
                    </div>
                    <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                      {item.description}
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                      <span className="text-[9px] font-mono text-slate-400">Node: {item.camCode}</span>
                      <button
                        onClick={() => {
                          setSelectedCamId(item.cam.id);
                          handleDispatchIncident(item);
                        }}
                        className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[9px] uppercase rounded transition-all"
                      >
                        Dispatch
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Add Custom Camera Stream Modal */}
      {showAddCamModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-amber-500" />
                Register New Traffic CCTV Feed
              </h3>
              <button
                onClick={() => setShowAddCamModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomCam} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Camera Code / ID</label>
                <input
                  type="text"
                  value={newCamCode}
                  onChange={(e) => setNewCamCode(e.target.value)}
                  placeholder="e.g. NHAI-ITS-CAM-9901"
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Junction / Intersection Name *</label>
                <input
                  type="text"
                  required
                  value={newCamName}
                  onChange={(e) => setNewCamName(e.target.value)}
                  placeholder="e.g. Outer Ring Road — Marathahalli Bridge"
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">City</label>
                  <input
                    type="text"
                    value={newCamCity}
                    onChange={(e) => setNewCamCity(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">State / Jurisdiction</label>
                  <input
                    type="text"
                    value={newCamState}
                    onChange={(e) => setNewCamState(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Corridor / Highway Name</label>
                <input
                  type="text"
                  value={newCamCorridor}
                  onChange={(e) => setNewCamCorridor(e.target.value)}
                  placeholder="e.g. NH-48 Express Highway"
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Video Stream URL (HLS / MP4 / RTSP-Web)</label>
                <input
                  type="url"
                  value={newCamUrl}
                  onChange={(e) => setNewCamUrl(e.target.value)}
                  placeholder="https://... / mp4 / hls stream URL"
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-900 dark:text-white focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">Leave empty to use high-quality simulated optical loop.</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddCamModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-md cursor-pointer"
                >
                  Register Camera Feed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
