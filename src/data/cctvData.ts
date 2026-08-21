export interface CCTVIncident {
  id: string;
  type: 'Speed Violation' | 'Stationary Vehicle' | 'Wrong Way' | 'Severe Congestion' | 'Pothole / Hazard' | 'Accident Alert';
  timestamp: string;
  confidence: number;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  vehiclePlate?: string;
  speedKmH?: number;
  description: string;
}

export interface TrafficCCTVCamera {
  id: string;
  code: string;
  name: string;
  corridor: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  status: 'ONLINE' | 'ALERT' | 'MAINTENANCE' | 'OFFLINE';
  resolution: string;
  fps: number;
  bitrate: string;
  streamType: 'simulated-live' | 'webcam' | 'custom-stream' | 'video-loop';
  videoUrl?: string;
  streamUrl?: string;
  direction: 'Northbound' | 'Southbound' | 'Eastbound' | 'Westbound' | 'Bidirectional' | '360 PTZ Junction';
  laneCount: number;
  currentSpeedKmH: number;
  speedLimitKmH: number;
  congestionLevel: 'Free Flow' | 'Moderate' | 'Heavy' | 'Gridlock';
  vehicleCount: {
    cars: number;
    trucks: number;
    bikes: number;
    buses: number;
  };
  detectedIncidents: CCTVIncident[];
  ptzCoordinates: { pan: number; tilt: number; zoom: number };
  lastHeartbeat: string;
  jurisdictionAgency: string;
  ipAddress: string;
  poleId: string;
}

export const INITIAL_TRAFFIC_CAMERAS: TrafficCCTVCamera[] = [
  {
    id: 'cam-del-01',
    code: 'DTP-ITS-CAM-0104',
    name: 'Ring Road — AIIMS Flyover Junction',
    corridor: 'Mahatma Gandhi Ring Road',
    city: 'New Delhi',
    state: 'Delhi',
    latitude: 28.5672,
    longitude: 77.2100,
    status: 'ALERT',
    resolution: '4K UHD (3840x2160)',
    fps: 30,
    bitrate: '8.4 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-traffic-at-a-busy-intersection-4009-large.mp4',
    direction: '360 PTZ Junction',
    laneCount: 6,
    currentSpeedKmH: 34,
    speedLimitKmH: 50,
    congestionLevel: 'Heavy',
    vehicleCount: {
      cars: 48,
      trucks: 6,
      bikes: 72,
      buses: 9,
    },
    detectedIncidents: [
      {
        id: 'inc-del-01',
        type: 'Accident Alert',
        timestamp: 'Just now (1 min ago)',
        confidence: 0.94,
        severity: 'Critical',
        description: 'Two-wheeler collision risk detected near AIIMS underpass merge.',
        speedKmH: 22,
      },
      {
        id: 'inc-del-02',
        type: 'Speed Violation',
        timestamp: '8 mins ago',
        confidence: 0.89,
        severity: 'High',
        vehiclePlate: 'DL-01-AB-4921',
        speedKmH: 78,
        description: 'Vehicle exceeded 50 km/h urban speed threshold.',
      },
    ],
    ptzCoordinates: { pan: 124, tilt: -12, zoom: 2.4 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'Delhi Traffic Police ITMS Central Command',
    ipAddress: '10.144.22.104',
    poleId: 'DTP-PL-AIIMS-04',
  },
  {
    id: 'cam-mum-02',
    code: 'MMRDA-ITS-CAM-0812',
    name: 'Bandra-Worli Sea Link — Southbound Toll Gantry',
    corridor: 'Bandra-Worli Sea Link Expressway',
    city: 'Mumbai',
    state: 'Maharashtra',
    latitude: 19.0330,
    longitude: 72.8164,
    status: 'ONLINE',
    resolution: '1080p 60fps',
    fps: 60,
    bitrate: '6.2 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-city-traffic-at-night-41584-large.mp4',
    direction: 'Southbound',
    laneCount: 8,
    currentSpeedKmH: 74,
    speedLimitKmH: 80,
    congestionLevel: 'Free Flow',
    vehicleCount: {
      cars: 94,
      trucks: 0,
      bikes: 0,
      buses: 12,
    },
    detectedIncidents: [
      {
        id: 'inc-mum-01',
        type: 'Speed Violation',
        timestamp: '4 mins ago',
        confidence: 0.96,
        severity: 'Medium',
        vehiclePlate: 'MH-02-CP-8833',
        speedKmH: 98,
        description: 'Over-speeding flagged at Gantry 3 Southbound.',
      },
    ],
    ptzCoordinates: { pan: 45, tilt: -8, zoom: 1.2 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'MMRDA Integrated Traffic Operations Control',
    ipAddress: '10.180.44.812',
    poleId: 'MMRDA-BWSL-G03',
  },
  {
    id: 'cam-blr-03',
    code: 'BTP-ITS-CAM-0330',
    name: 'Silk Board Junction — Hosur Road Interchange',
    corridor: 'Outer Ring Road (ORR) Corridor',
    city: 'Bengaluru',
    state: 'Karnataka',
    latitude: 12.9176,
    longitude: 77.6238,
    status: 'ALERT',
    resolution: '1080p 30fps',
    fps: 30,
    bitrate: '5.1 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-cars-moving-in-a-crowded-city-street-4091-large.mp4',
    direction: '360 PTZ Junction',
    laneCount: 8,
    currentSpeedKmH: 14,
    speedLimitKmH: 50,
    congestionLevel: 'Gridlock',
    vehicleCount: {
      cars: 112,
      trucks: 14,
      bikes: 140,
      buses: 22,
    },
    detectedIncidents: [
      {
        id: 'inc-blr-01',
        type: 'Severe Congestion',
        timestamp: '3 mins ago',
        confidence: 0.99,
        severity: 'High',
        description: 'Average corridor speed dropped below 15 km/h across 6 lanes.',
      },
      {
        id: 'inc-blr-02',
        type: 'Stationary Vehicle',
        timestamp: '12 mins ago',
        confidence: 0.91,
        severity: 'High',
        vehiclePlate: 'KA-01-MJ-9912',
        description: 'Disabled freight vehicle obstructing Lane 2 towards HSR.',
      },
    ],
    ptzCoordinates: { pan: 210, tilt: -15, zoom: 3.1 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'Bengaluru Traffic Police (BTP) TMC',
    ipAddress: '10.160.88.330',
    poleId: 'BTP-SB-08',
  },
  {
    id: 'cam-nh44-04',
    code: 'NHAI-ITS-CAM-4402',
    name: 'NH-44 Expressway — Palwal Toll Plaza KM 62',
    corridor: 'NH-44 North-South Highway',
    city: 'Faridabad / Palwal',
    state: 'Haryana',
    latitude: 28.1487,
    longitude: 77.3320,
    status: 'ONLINE',
    resolution: '4K UHD (3840x2160)',
    fps: 30,
    bitrate: '9.0 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-traffic-on-a-highway-at-sunset-41712-large.mp4',
    direction: 'Northbound',
    laneCount: 6,
    currentSpeedKmH: 82,
    speedLimitKmH: 90,
    congestionLevel: 'Free Flow',
    vehicleCount: {
      cars: 62,
      trucks: 38,
      bikes: 15,
      buses: 18,
    },
    detectedIncidents: [],
    ptzCoordinates: { pan: 180, tilt: -5, zoom: 1.0 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'NHAI Regional Traffic Management Center (RTMC)',
    ipAddress: '10.200.44.02',
    poleId: 'NHAI-KM62-N01',
  },
  {
    id: 'cam-chn-05',
    code: 'GCTP-ITS-CAM-0518',
    name: 'Anna Salai — Guindy Kathipara Cloverleaf',
    corridor: 'Grand Southern Trunk (GST) Road',
    city: 'Chennai',
    state: 'Tamil Nadu',
    latitude: 13.0067,
    longitude: 80.2025,
    status: 'ONLINE',
    resolution: '1080p 60fps',
    fps: 60,
    bitrate: '6.8 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-cars-on-a-highway-intersection-41583-large.mp4',
    direction: 'Bidirectional',
    laneCount: 8,
    currentSpeedKmH: 48,
    speedLimitKmH: 60,
    congestionLevel: 'Moderate',
    vehicleCount: {
      cars: 55,
      trucks: 8,
      bikes: 86,
      buses: 14,
    },
    detectedIncidents: [
      {
        id: 'inc-chn-01',
        type: 'Wrong Way',
        timestamp: '15 mins ago',
        confidence: 0.87,
        severity: 'Critical',
        vehiclePlate: 'TN-09-BK-1102',
        description: 'Auto-rickshaw attempted wrong-way entry on ramp C.',
      },
    ],
    ptzCoordinates: { pan: 88, tilt: -20, zoom: 1.8 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'Greater Chennai Traffic Police Control Command',
    ipAddress: '10.120.77.518',
    poleId: 'GCTP-KP-02',
  },
  {
    id: 'cam-hyd-06',
    code: 'HC-ITS-CAM-0902',
    name: 'Gachibowli Junction — HITEC City Flyover',
    corridor: 'Nehru Outer Ring Road (ORR)',
    city: 'Hyderabad',
    state: 'Telangana',
    latitude: 17.4401,
    longitude: 78.3489,
    status: 'ONLINE',
    resolution: '4K UHD (3840x2160)',
    fps: 30,
    bitrate: '8.2 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-traffic-in-a-busy-city-at-night-41585-large.mp4',
    direction: 'Westbound',
    laneCount: 6,
    currentSpeedKmH: 52,
    speedLimitKmH: 60,
    congestionLevel: 'Moderate',
    vehicleCount: {
      cars: 68,
      trucks: 4,
      bikes: 92,
      buses: 8,
    },
    detectedIncidents: [],
    ptzCoordinates: { pan: 310, tilt: -10, zoom: 1.5 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'Cyberabad Police ITMS Integrated Command',
    ipAddress: '10.190.33.902',
    poleId: 'CYB-GB-01',
  },
  {
    id: 'cam-ye-07',
    code: 'YEIDA-ITS-CAM-1650',
    name: 'Yamuna Expressway — Jewar Interchange KM 45',
    corridor: 'Yamuna Expressway (Greater Noida - Agra)',
    city: 'Greater Noida / Jewar',
    state: 'Uttar Pradesh',
    latitude: 28.2140,
    longitude: 77.6180,
    status: 'ALERT',
    resolution: '4K UHD (3840x2160)',
    fps: 60,
    bitrate: '10.2 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fast-traffic-on-a-highway-at-night-41586-large.mp4',
    direction: 'Southbound',
    laneCount: 6,
    currentSpeedKmH: 104,
    speedLimitKmH: 100,
    congestionLevel: 'Free Flow',
    vehicleCount: {
      cars: 82,
      trucks: 24,
      bikes: 4,
      buses: 10,
    },
    detectedIncidents: [
      {
        id: 'inc-ye-01',
        type: 'Speed Violation',
        timestamp: 'Just now (2 mins ago)',
        confidence: 0.98,
        severity: 'High',
        vehiclePlate: 'UP-16-DD-9009',
        speedKmH: 138,
        description: 'Extreme speed violation (138 km/h on 100 km/h expressway).',
      },
    ],
    ptzCoordinates: { pan: 160, tilt: -6, zoom: 1.0 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'YEIDA Expressway Highway Patrol Command',
    ipAddress: '10.210.66.165',
    poleId: 'YE-KM45-S02',
  },
  {
    id: 'cam-jpr-08',
    code: 'JDA-ITS-CAM-0210',
    name: 'Jaipur Bypass — Ajmer Road 200 Ft Interchange',
    corridor: 'NH-48 Jaipur Western Ring Road',
    city: 'Jaipur',
    state: 'Rajasthan',
    latitude: 26.8920,
    longitude: 75.7480,
    status: 'ONLINE',
    resolution: '1080p 30fps',
    fps: 30,
    bitrate: '4.8 Mbps',
    streamType: 'video-loop',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-traffic-at-a-busy-intersection-4009-large.mp4',
    direction: 'Bidirectional',
    laneCount: 6,
    currentSpeedKmH: 58,
    speedLimitKmH: 70,
    congestionLevel: 'Free Flow',
    vehicleCount: {
      cars: 41,
      trucks: 29,
      bikes: 44,
      buses: 7,
    },
    detectedIncidents: [
      {
        id: 'inc-jpr-01',
        type: 'Pothole / Hazard',
        timestamp: '25 mins ago',
        confidence: 0.85,
        severity: 'Medium',
        description: 'Road surface deformation flagged on outer service lane.',
      },
    ],
    ptzCoordinates: { pan: 270, tilt: -14, zoom: 1.6 },
    lastHeartbeat: 'Real-time (Active)',
    jurisdictionAgency: 'Jaipur Smart City Control Center (JSCDL)',
    ipAddress: '10.150.12.210',
    poleId: 'JDA-AR-04',
  }
];
