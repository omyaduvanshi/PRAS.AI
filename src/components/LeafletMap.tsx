import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

import { AccidentRecord, HazardReport, RouteScenario } from '../types/pras';

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  routeScenario?: RouteScenario | null;
  activeHazards?: HazardReport[];
  accidents?: AccidentRecord[];
  onSelectHazard?: (hazard: HazardReport) => void;
  onMapClickLocation?: (lat: number, lng: number) => void;
  selectableLocation?: boolean;
  selectedCoords?: [number, number] | null;
  height?: string;
  showHotspotsHeatmap?: boolean;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  center = [28.6139, 77.2090],
  zoom = 13,
  routeScenario,
  activeHazards = [],
  accidents = [],
  onSelectHazard,
  onMapClickLocation,
  selectableLocation = false,
  selectedCoords,
  height = '480px',
  showHotspotsHeatmap = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: center as L.LatLngExpression,
        zoom,
        zoomControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Dark / Clean Vector Tile Layer from CartoDB or OpenStreetMap
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      layerGroupRef.current = layerGroup;
      mapInstanceRef.current = map;

      // Handle map clicks for selecting locations
      map.on('click', (e: L.LeafletMouseEvent) => {
        if (onMapClickLocation) {
          onMapClickLocation(e.latlng.lat, e.latlng.lng);
        }
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Center view update when center prop changes
  useEffect(() => {
    if (mapInstanceRef.current && center) {
      mapInstanceRef.current.setView(center, zoom, { animate: true });
    }
  }, [center, zoom]);

  // Render Overlays
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // 1. Render Route Polyline & Alternative Route if present
    if (routeScenario) {
      // Primary Route
      const routeColor =
        routeScenario.risk_level === 'HIGH'
          ? '#e11d48'
          : routeScenario.risk_level === 'MEDIUM'
          ? '#d97706'
          : '#059669';

      const polyline = L.polyline(routeScenario.geometry, {
        color: routeColor,
        weight: 6,
        opacity: 0.85,
        lineCap: 'round',
      }).addTo(layerGroup);

      // Start & End Pins
      const startPoint = routeScenario.geometry[0];
      const endPoint = routeScenario.geometry[routeScenario.geometry.length - 1];

      const startIcon = L.divIcon({
        className: 'custom-map-icon',
        html: `<div class="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white ring-2 ring-emerald-500/40">A</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const endIcon = L.divIcon({
        className: 'custom-map-icon',
        html: `<div class="w-8 h-8 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white ring-2 ring-slate-500/40">B</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      L.marker(startPoint, { icon: startIcon })
        .bindTooltip(`<b>Origin:</b> ${routeScenario.origin_name}`, { permanent: false })
        .addTo(layerGroup);

      L.marker(endPoint, { icon: endIcon })
        .bindTooltip(`<b>Destination:</b> ${routeScenario.destination_name}`, { permanent: false })
        .addTo(layerGroup);

      // Alternative Route Polyline
      if (routeScenario.alternative_route) {
        const altPolyline = L.polyline(routeScenario.alternative_route.geometry, {
          color: '#2563eb',
          weight: 5,
          dashArray: '8, 8',
          opacity: 0.8,
        }).addTo(layerGroup);

        altPolyline.bindTooltip(
          `<b>${routeScenario.alternative_route.name}</b><br/>Risk Score: ${routeScenario.alternative_route.risk_score} (LOW)<br/>${routeScenario.alternative_route.safety_benefit}`,
          { permanent: false }
        );
      }

      // Fit map bounds to show full route
      map.fitBounds(polyline.getBounds(), { padding: [50, 50] });
    }

    // 2. Render Active Hazards
    activeHazards.forEach((hz) => {
      const isCritical = hz.severity === 'Critical' || hz.severity === 'High';
      const colorClass =
        hz.severity === 'Critical'
          ? 'bg-rose-600 ring-rose-500/50'
          : hz.severity === 'High'
          ? 'bg-amber-600 ring-amber-500/50'
          : 'bg-blue-600 ring-blue-500/50';

      const hazardIcon = L.divIcon({
        className: 'custom-map-icon',
        html: `<div class="relative group cursor-pointer">
          <div class="w-7 h-7 rounded-full ${colorClass} text-white flex items-center justify-center font-bold text-xs shadow-md border-2 border-white ring-2 transition-transform hover:scale-125">
            ⚠️
          </div>
          ${
            isCritical
              ? `<span class="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping"></span>`
              : ''
          }
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([hz.latitude, hz.longitude], { icon: hazardIcon }).addTo(layerGroup);

      marker.bindPopup(`
        <div class="p-2 min-w-[200px] font-sans">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              ${hz.report_code}
            </span>
            <span class="text-xs font-bold px-1.5 py-0.5 rounded ${
              hz.severity === 'Critical'
                ? 'bg-rose-100 text-rose-700'
                : hz.severity === 'High'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-blue-100 text-blue-700'
            }">${hz.severity}</span>
          </div>
          <h4 class="font-bold text-slate-900 text-sm mb-1">${hz.hazard_type}</h4>
          <p class="text-xs text-slate-600 mb-2">${hz.location_name}</p>
          <div class="text-[11px] text-slate-500 bg-slate-50 p-1.5 rounded mb-2 border border-slate-200">
            ${hz.description}
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-500">
            <span>Status: <b>${hz.status}</b></span>
          </div>
        </div>
      `);

      marker.on('click', () => {
        if (onSelectHazard) onSelectHazard(hz);
      });
    });

    // 3. Render Accident Blackspots
    accidents.forEach((acc) => {
      const accIcon = L.divIcon({
        className: 'custom-map-icon',
        html: `<div class="w-6 h-6 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center text-[10px] font-black border border-amber-400/50 shadow-md ring-1 ring-slate-900/20" title="${acc.location_name}">
          💥
        </div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker([acc.latitude, acc.longitude], { icon: accIcon })
        .bindTooltip(
          `<b>Historical Accident Blackspot</b><br/>${acc.location_name}<br/>Severity: ${acc.severity} (${acc.count} vehicles)<br/>Cause: ${acc.cause}`,
          { permanent: false }
        )
        .addTo(layerGroup);

      // Render risk hotspot circle
      const circleColor = acc.severity === 'Fatal' || acc.severity === 'Severe' ? '#e11d48' : acc.severity === 'Moderate' ? '#f59e0b' : '#10b981';
      L.circle([acc.latitude, acc.longitude], {
        color: circleColor,
        fillColor: circleColor,
        fillOpacity: 0.15,
        radius: acc.severity === 'Fatal' ? 450 : acc.severity === 'Severe' ? 350 : 250,
      }).addTo(layerGroup);
    });

    // 4. Render Selected / User Location Pin
    if (selectedCoords) {
      const pinIcon = L.divIcon({
        className: 'custom-map-icon',
        html: `<div class="w-9 h-9 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm shadow-xl border-2 border-white ring-4 ring-amber-500/30">
          📍
        </div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
      });

      L.marker(selectedCoords, { icon: pinIcon })
        .bindTooltip('<b>Selected Location Target</b>', { permanent: false, direction: 'top' })
        .addTo(layerGroup);

      if (!routeScenario) {
        map.setView(selectedCoords, Math.max(zoom, 14), { animate: true });
      }
    }
  }, [routeScenario, activeHazards, accidents, selectableLocation, selectedCoords, showHotspotsHeatmap]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
      <div ref={mapContainerRef} style={{ height, width: '100%' }} className="z-0" />
      
      {selectableLocation && (
        <div className="absolute top-3 left-3 z-10 bg-slate-900/90 text-white text-xs px-3 py-1.5 rounded-lg shadow-lg backdrop-blur-md flex items-center gap-2 border border-slate-700/50">
          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
          Click anywhere on map to set hazard coordinates
        </div>
      )}
    </div>
  );
};
