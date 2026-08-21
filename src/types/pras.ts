export interface RiskConfig {
  accident_history_weight: number;
  traffic_weight: number;
  road_condition_weight: number;
  weather_weight: number;
  hazards_weight: number;
  low_threshold?: number;
  medium_threshold?: number;
}

export type AppView = 'landing' | 'citizen-prediction' | 'citizen-report' | 'authority' | 'government' | 'cctv-monitor';

export type UserRole = 'citizen' | 'authority' | 'government';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  agencyName?: string;
  phone?: string;
  officerId?: string;
  designation?: string;
  created_at: string;
}

export type HazardType = 
  | 'Pothole'
  | 'Broken Traffic Light'
  | 'Flooding / Waterlogging'
  | 'Blackspot / Poor Lighting'
  | 'Oil Spill'
  | 'Debris / Obstruction'
  | 'Sharp Curve Danger'
  | 'Active Construction';

export type HazardSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export type ReportStatus = 'Submitted' | 'Under Review' | 'Action Taken' | 'Resolved';

export interface HazardReport {
  id: string;
  report_code: string;
  citizen_id: string;
  citizen_name: string;
  hazard_type: HazardType;
  latitude: number;
  longitude: number;
  location_name: string;
  severity: HazardSeverity;
  description: string;
  image_url?: string;
  status: ReportStatus;
  authority_remark?: string;
  source?: string;
  created_at: string;
  updated_at: string;
}

export interface AccidentRecord {
  id: string;
  latitude: number;
  longitude: number;
  location_name: string;
  date: string;
  time: string;
  severity: 'Minor' | 'Moderate' | 'Severe' | 'Fatal';
  count: number;
  cause: string;
  weather_condition: string;
  road_condition: string;
  source: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  start_coords: [number, number];
  end_coords: [number, number];
  road_condition: 'Good' | 'Moderate' | 'Poor' | 'Hazardous';
  traffic_level: 'Low' | 'Medium' | 'High' | 'Congested';
  accident_history_score: number; // 0-100
}

export interface HourlyWeatherForecast {
  time: string;
  temperature_c: number;
  precipitation_probability: number;
  precipitation_mm: number;
  condition: string;
}

export interface DailyWeatherForecast {
  date: string;
  max_temp_c: number;
  min_temp_c: number;
  precipitation_sum_mm: number;
  precipitation_probability_max: number;
  condition: string;
}

export interface WeatherData {
  temperature_c: number;
  feels_like_c?: number;
  condition: 'Clear Sky' | 'Light Rain' | 'Heavy Rain' | 'Dense Fog' | 'Thunderstorm';
  condition_text?: string;
  precipitation_mm: number;
  precipitation_probability?: number;
  visibility_km: number;
  wind_speed_kmh: number;
  wind_direction_deg?: number;
  wind_gusts_kmh?: number;
  humidity_percent?: number;
  pressure_hpa?: number;
  uv_index?: number;
  aqi_pm25?: number;
  aqi_label?: string;
  is_day?: boolean;
  weather_code?: number;
  source?: string;
  timestamp: string;
  hourly_forecast?: HourlyWeatherForecast[];
  daily_forecast?: DailyWeatherForecast[];
}

export interface RiskFactor {
  factor: string;
  score: number; // 0-100
  weightPercentage: number;
  description: string;
  impact: 'positive' | 'negative' | 'neutral';
}

export interface RouteScenario {
  id: string;
  origin_name: string;
  origin_coords: [number, number]; // [lat, lng]
  destination_name: string;
  destination_coords: [number, number]; // [lat, lng]
  route_name: string;
  distance_km: number;
  duration_mins: number;
  risk_score: number; // 0-100
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  factors: RiskFactor[];
  geometry: [number, number][]; // Array of [lat, lng]
  safety_recommendations: string[];
  alternative_route?: {
    name: string;
    distance_km: number;
    duration_mins: number;
    risk_score: number;
    risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
    geometry: [number, number][];
    safety_benefit: string;
  };
}

export interface GlobalLocationState {
  selectedCoords: [number, number]; // [lat, lng]
  locationName: string;
  locationSource: 'GPS' | 'Search' | 'Map Click' | 'Default India' | 'Preset';
  isLiveGpsActive: boolean;
  gpsError: string | null;
  stateName?: string;
  cityName?: string;
}

export interface AdminLocationFilter {
  level: 'national' | 'state' | 'city' | 'corridor';
  stateName: string; // e.g. 'All India' | 'Delhi' | 'Rajasthan' | 'Maharashtra' | 'Karnataka' | 'Uttar Pradesh'
  cityName: string; // e.g. 'All Cities' | 'New Delhi' | 'Jaipur' | 'Mumbai' | 'Bengaluru' | 'Lucknow'
  corridorName: string; // e.g. 'All Corridors' | 'NH-44 Corridor' | 'Outer Ring Road' | 'Jaipur Bypass NH-48'
}

export interface LocationRiskReportData {
  reportId: string;
  generatedAt: string;
  locationName: string;
  latitude: number;
  longitude: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY HIGH';
  weatherCondition: string;
  temperatureC?: number;
  trafficLevel: string;
  roadCondition: string;
  highRiskTimePeriod: string;
  historicalAccidents2km: number;
  severeAccidents2km: number;
  forecast24h: { riskScore: number; riskLevel: string; weather: string };
  forecast48h: { riskScore: number; riskLevel: string; weather: string };
  topRiskFactors: Array<{ factor: string; score: number; description: string }>;
  aiRecommendations: string[];
  dataStatus: {
    gpsStatus: 'LIVE' | 'DEFAULT INDIA' | 'MANUAL';
    weatherStatus: 'LIVE (Open-Meteo)' | 'FALLBACK / DEMO';
    trafficStatus: 'DEMO SIMULATION';
    accidentDataStatus: 'HISTORICAL DATASET';
    forecastStatus: 'MODEL PROJECTION';
  };
}

