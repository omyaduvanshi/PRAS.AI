import { AccidentRecord, HazardReport, RiskConfig, RiskFactor, RouteScenario } from '../types/pras';

export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function evaluateCustomRouteRisk(
  routeGeometry: [number, number][],
  accidents: AccidentRecord[],
  hazards: HazardReport[],
  config: RiskConfig,
  weatherCondition: 'Clear Sky' | 'Light Rain' | 'Heavy Rain' | 'Dense Fog' | 'Thunderstorm' = 'Light Rain',
  trafficLevel: 'Low' | 'Medium' | 'High' | 'Congested' = 'Medium',
  isNightTime: boolean = false
): { risk_score: number; risk_level: 'LOW' | 'MEDIUM' | 'HIGH'; factors: RiskFactor[]; safety_recommendations: string[] } {
  // 1. Calculate Proximity to Accident Blackspots
  let totalAccidentImpact = 0;
  let nearbyAccidentCount = 0;

  accidents.forEach((acc) => {
    // find min distance from accident to any point in route geometry
    let minDistance = Infinity;
    routeGeometry.forEach(([lat, lng]) => {
      const d = calculateDistanceKm(lat, lng, acc.latitude, acc.longitude);
      if (d < minDistance) minDistance = d;
    });

    if (minDistance < 0.8) { // within 800m
      nearbyAccidentCount++;
      const severityMultiplier = acc.severity === 'Fatal' ? 3.0 : acc.severity === 'Severe' ? 2.2 : acc.severity === 'Moderate' ? 1.4 : 1.0;
      totalAccidentImpact += (1 - minDistance / 0.8) * 25 * severityMultiplier;
    }
  });

  const accidentScore = Math.min(100, Math.round(totalAccidentImpact));

  // 2. Active Hazards Proximity
  let totalHazardImpact = 0;
  let activeHazardCount = 0;

  hazards.forEach((hz) => {
    if (hz.status === 'Resolved') return; // resolved hazards don't increase active risk

    let minDistance = Infinity;
    routeGeometry.forEach(([lat, lng]) => {
      const d = calculateDistanceKm(lat, lng, hz.latitude, hz.longitude);
      if (d < minDistance) minDistance = d;
    });

    if (minDistance < 0.6) { // within 600m
      activeHazardCount++;
      const sevMult = hz.severity === 'Critical' ? 35 : hz.severity === 'High' ? 25 : hz.severity === 'Medium' ? 15 : 8;
      totalHazardImpact += (1 - minDistance / 0.6) * sevMult;
    }
  });

  const hazardScore = Math.min(100, Math.round(totalHazardImpact));

  // 3. Traffic Density Score
  const trafficScores = {
    Low: 15,
    Medium: 45,
    High: 75,
    Congested: 90,
  };
  const trafficScore = trafficScores[trafficLevel] || 45;

  // 4. Weather Score
  const weatherScores = {
    'Clear Sky': 10,
    'Light Rain': 45,
    'Heavy Rain': 78,
    'Dense Fog': 88,
    'Thunderstorm': 95,
  };
  let weatherScore = weatherScores[weatherCondition] || 45;
  if (isNightTime) {
    weatherScore = Math.min(100, weatherScore + 15);
  }

  // 5. Road Condition Proxy Score (derived from hazards + accident density + night time)
  let roadConditionScore = Math.round((hazardScore * 0.4) + (accidentScore * 0.4) + (isNightTime ? 20 : 10));
  roadConditionScore = Math.min(100, Math.max(15, roadConditionScore));

  // Calculate Weighted Composite Score
  const rawScore =
    accidentScore * config.accident_history_weight +
    trafficScore * config.traffic_weight +
    roadConditionScore * config.road_condition_weight +
    weatherScore * config.weather_weight +
    hazardScore * config.hazards_weight;

  const finalScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  // Determine Risk Level
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  if (finalScore > config.medium_threshold) {
    riskLevel = 'HIGH';
  } else if (finalScore > config.low_threshold) {
    riskLevel = 'MEDIUM';
  }

  // Build Factors Array
  const factors: RiskFactor[] = [
    {
      factor: 'Accident History',
      score: accidentScore,
      weightPercentage: Math.round(config.accident_history_weight * 100),
      description: nearbyAccidentCount > 0
        ? `${nearbyAccidentCount} crash record(s) detected near this route segment.`
        : 'Low historical accident density along route segment.',
      impact: accidentScore > 50 ? 'negative' : accidentScore < 25 ? 'positive' : 'neutral',
    },
    {
      factor: 'Active Citizen Hazards',
      score: hazardScore,
      weightPercentage: Math.round(config.hazards_weight * 100),
      description: activeHazardCount > 0
        ? `${activeHazardCount} active citizen-reported hazard(s) require caution.`
        : 'No unresolved hazards currently reported along route.',
      impact: hazardScore > 40 ? 'negative' : 'positive',
    },
    {
      factor: 'Traffic Congestion',
      score: trafficScore,
      weightPercentage: Math.round(config.traffic_weight * 100),
      description: `${trafficLevel} congestion level estimated for current timeframe.`,
      impact: trafficScore > 60 ? 'negative' : trafficScore < 30 ? 'positive' : 'neutral',
    },
    {
      factor: 'Weather & Visibility',
      score: weatherScore,
      weightPercentage: Math.round(config.weather_weight * 100),
      description: `${weatherCondition}${isNightTime ? ' (Night Driving)' : ''} affects traction and sightlines.`,
      impact: weatherScore > 50 ? 'negative' : 'positive',
    },
    {
      factor: 'Road Surface Condition',
      score: roadConditionScore,
      weightPercentage: Math.round(config.road_condition_weight * 100),
      description: roadConditionScore > 50 ? 'Potential uneven surface, puddles, or limited pavement lighting.' : 'Well-maintained roadway segment.',
      impact: roadConditionScore > 50 ? 'negative' : 'positive',
    },
  ];

  // Recommendations
  const recommendations: string[] = [];
  if (hazardScore > 30) {
    recommendations.push('Watch for active road hazards flagged by citizens (potholes/signals).');
  }
  if (weatherScore > 40) {
    recommendations.push('Increase vehicle following distance due to reduced braking traction.');
  }
  if (accidentScore > 50) {
    recommendations.push('Approach high-density crash intersections with heightened alertness.');
  }
  if (isNightTime) {
    recommendations.push('Ensure headlights are clean and rely on high-beam where safe.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Route is operating under optimal safe conditions. Drive responsibly.');
  }

  return {
    risk_score: finalScore,
    risk_level: riskLevel,
    factors,
    safety_recommendations: recommendations,
  };
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY HIGH';

export function getRiskLevelFromScore(score: number): RiskLevel {
  if (score >= 75) return 'VERY HIGH';
  if (score >= 50) return 'HIGH';
  if (score >= 25) return 'MEDIUM';
  return 'LOW';
}

export function generateForecastTimeline(
  baseScore: number,
  weatherCondition: string,
  trafficLevel: string,
  isNight: boolean
): Array<{ timeLabel: string; hoursAhead: number; riskScore: number; riskLevel: RiskLevel; weather: string; traffic: string }> {
  // Projections for +6h, +12h, +24h, +48h
  const intervals = [
    { label: 'Next 6 Hours', hours: 6, weatherShift: 'Light Rain', trafficShift: 'High', night: true },
    { label: 'Next 12 Hours', hours: 12, weatherShift: 'Dense Fog', trafficShift: 'Medium', night: false },
    { label: 'Next 24 Hours', hours: 24, weatherShift: 'Clear Sky', trafficShift: 'High', night: false },
    { label: 'Next 48 Hours', hours: 48, weatherShift: 'Clear Sky', trafficShift: 'Low', night: false },
  ];

  return intervals.map((int) => {
    let scoreModifier = 0;
    if (int.weatherShift === 'Dense Fog') scoreModifier += 18;
    if (int.weatherShift === 'Heavy Rain') scoreModifier += 22;
    if (int.weatherShift === 'Clear Sky') scoreModifier -= 15;
    if (int.trafficShift === 'High') scoreModifier += 10;
    if (int.trafficShift === 'Low') scoreModifier -= 12;
    if (int.night) scoreModifier += 8;

    const projectedScore = Math.min(98, Math.max(12, baseScore + scoreModifier));
    return {
      timeLabel: int.label,
      hoursAhead: int.hours,
      riskScore: projectedScore,
      riskLevel: getRiskLevelFromScore(projectedScore),
      weather: int.weatherShift,
      traffic: int.trafficShift,
    };
  });
}

export function getRiskBadgeColor(level: RiskLevel | 'LOW' | 'MEDIUM' | 'HIGH'): { bg: string; text: string; border: string; glow: string } {
  switch (level) {
    case 'LOW':
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-500/30',
        glow: 'shadow-emerald-500/20',
      };
    case 'MEDIUM':
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-500/30',
        glow: 'shadow-amber-500/20',
      };
    case 'HIGH':
      return {
        bg: 'bg-orange-500/10',
        text: 'text-orange-700 dark:text-orange-400',
        border: 'border-orange-500/30',
        glow: 'shadow-orange-500/20',
      };
    case 'VERY HIGH':
      return {
        bg: 'bg-rose-500/10',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-500/30',
        glow: 'shadow-rose-500/20',
      };
  }
}
