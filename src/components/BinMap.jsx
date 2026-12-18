import { useState, useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Plus,
  Minus,
  LocateFixed,
  Truck,
  Navigation,
  Layers,
} from 'lucide-react';
import { DEPOT_NODE, buildFullRoadTrack } from '../../shared/cityGraph.mjs';
import { STATUS_META } from '../utils/format';

// Maps backend [x: 0..1000, y: 0..620] into the central river + park region of /city-map.jpg (415x739)
const IMG_W = 415;
const IMG_H = 739;
const VIEW_BOUNDS = [
  [235, 30],
  [495, 385],
];

function xyToMapCoords(x = 500, y = 310) {
  const lat = 525 - (y / 620) * 310;
  const lng = 28 + (x / 1000) * 359;
  return [lat, lng];
}

function buildPinHtml(bin, stopOrder, isSelected) {
  const meta = STATUS_META[bin.status] || STATUS_META.partially_filled;
  const isOverflow = bin.status === 'overflowing';
  const isWokwi = bin.sensorSource === 'wokwi-live';
  const size = stopOrder ? 30 : 20;

  return `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
      ${
        isOverflow
          ? `<span class="animate-pulse-ring" style="position:absolute;width:${size + 14}px;height:${size + 14}px;border-radius:999px;background:${meta.color};opacity:0.32;"></span>`
          : ''
      }
      <div style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:999px;
        background:${meta.color};
        border:${isSelected ? '3px solid #181B2A' : '2.5px solid #FFFFFF'};
        box-shadow:0 3px 10px rgba(15,23,42,0.28);
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        ${
          stopOrder
            ? `<span style="color:#FFFFFF;font-weight:800;font-size:12px;line-height:1;">${stopOrder}</span>`
            : `<span style="width:6px;height:6px;border-radius:999px;background:#FFFFFF;opacity:0.9;"></span>`
        }
      </div>
      ${
        isWokwi
          ? `<span style="position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:999px;background:#10B981;border:2px solid #FFFFFF;"></span>`
          : ''
      }
      ${
        isSelected
          ? `<span style="margin-top:4px;background:#181B2A;color:#FFFFFF;border-radius:999px;padding:1px 7px;font-size:9.5px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(15,23,42,0.2);">${bin.id}</span>`
          : ''
      }
    </div>
  `;
}

function buildDepotHtml() {
  return `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
      <div style="width:28px;height:28px;border-radius:9px;background:#FFFFFF;border:3px solid #6C47FF;box-shadow:0 4px 12px rgba(108,71,255,0.3);display:flex;align-items:center;justify-content:center;">
        <div style="width:10px;height:10px;border-radius:3px;background:#6C47FF;"></div>
      </div>
      <span style="margin-top:3px;background:#6C47FF;color:#FFFFFF;border-radius:999px;padding:1px 7px;font-size:9px;font-weight:800;letter-spacing:0.4px;box-shadow:0 2px 6px rgba(108,71,255,0.35);">DEPOT</span>
    </div>
  `;
}

function buildTruckHtml(truck) {
  const angle = truck.headingDeg || 0;
  const flip = Math.abs(angle) > 90;
  const rot = flip ? angle + 180 : angle;
  const scaleX = flip ? -1 : 1;
  return `
    <div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;">
      <div style="
        width:42px;height:42px;border-radius:999px;
        background:rgba(108,71,255,0.18);
        display:flex;align-items:center;justify-content:center;
      ">
        <div style="transform:rotate(${rot}deg) scale(${scaleX},1);width:34px;height:22px;border-radius:7px;background:#6C47FF;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(108,71,255,0.45);display:flex;align-items:center;padding:2px 3px;gap:2px;">
          <div style="flex:1;height:12px;border-radius:3px;background:#FFFFFF;"></div>
          <div style="width:8px;height:11px;border-radius:2px;background:#EDE9FE;display:flex;align-items:center;justify-content:center;">
            <div style="width:4px;height:6px;border-radius:1px;background:#6C47FF;"></div>
          </div>
        </div>
      </div>
      <span style="margin-top:1px;background:#181B2A;color:#FFFFFF;border-radius:999px;padding:1px 6px;font-size:9px;font-weight:700;">${truck.id}</span>
    </div>
  `;
}

export default function BinMap({
  bins = [],
  route = null,
  depot = DEPOT_NODE,
  trucks = [],
  selectedBinId = null,
  onSelectBin,
  compact = false,
  showRoute = true,
  filterStatus: controlledFilter = null,
  onChangeFilter = null,
}) {
  const [internalFilter, setInternalFilter] = useState('all');
  const [mapMode, setMapMode] = useState('custom'); // 'custom' (user map) | 'satellite'

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseLayerRef = useRef(null);
  const routeGroupRef = useRef(null);
  const markerGroupRef = useRef(null);
  const truckGroupRef = useRef(null);

  const filter = controlledFilter ?? internalFilter;
  const setFilter = onChangeFilter ?? setInternalFilter;

  const stopOrderMap = useMemo(() => {
    const m = new Map();
    if (route?.stops) {
      route.stops.forEach((s) => m.set(s.binId, s.order));
    }
    return m;
  }, [route]);

  const visibleBins = useMemo(
    () => bins.filter((b) => (filter === 'all' ? true : b.status === filter)),
    [bins, filter]
  );

  const activeTruck = trucks.find((t) => t.status === 'en_route') || trucks[0];

  // Re-initialize Leaflet cleanly when switching between Custom Image CRS and Satellite CRS
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const isSat = mapMode === 'satellite';
    const map = L.map(mapContainerRef.current, {
      crs: isSat ? L.CRS.EPSG3857 : L.CRS.Simple,
      minZoom: isSat ? 12 : 0,
      maxZoom: isSat ? 19 : 4,
      zoomSnap: 0.25,
      zoomControl: false,
      attributionControl: false,
    });

    if (isSat) {
      map.setView([depot.lat || 28.6139, depot.lng || 77.209], 14);
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      ).addTo(map);
    } else {
      const fullBounds = [
        [0, 0],
        [IMG_H, IMG_W],
      ];
      baseLayerRef.current = L.imageOverlay('/city-map.jpg', fullBounds).addTo(map);
      map.setMaxBounds(fullBounds);
      map.fitBounds(VIEW_BOUNDS, { animate: false });
    }

    routeGroupRef.current = L.layerGroup().addTo(map);
    markerGroupRef.current = L.layerGroup().addTo(map);
    truckGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [mapMode]);

  // Render Route Polyline
  useEffect(() => {
    const group = routeGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!showRoute || !route?.stops?.length) return;

    const track =
      route?.roadTrack?.waypoints?.length > 1
        ? route.roadTrack
        : buildFullRoadTrack(depot.roadNodeId || 'n_depot', route.stops);

    const pts = (track.waypoints || []).map((wp) =>
      mapMode === 'satellite'
        ? [
            DEPOT_NODE.lat + ((310 - wp.y) / 620) * 0.042,
            DEPOT_NODE.lng + ((wp.x - 500) / 1000) * 0.052,
          ]
        : xyToMapCoords(wp.x, wp.y)
    );

    if (pts.length < 2) return;

    L.polyline(pts, {
      color: '#6C47FF',
      weight: 8,
      opacity: 0.18,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(group);

    L.polyline(pts, {
      color: '#6C47FF',
      weight: 4,
      opacity: 0.9,
      dashArray: '8 8',
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(group);
  }, [showRoute, route, depot, mapMode]);

  // Render Depot & Bin Markers
  useEffect(() => {
    const group = markerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const depotPos =
      mapMode === 'satellite'
        ? [depot.lat, depot.lng]
        : xyToMapCoords(depot.x, depot.y);

    const depotIcon = L.divIcon({
      className: 'gmap-div-icon',
      html: buildDepotHtml(),
      iconSize: [60, 48],
      iconAnchor: [0, 0],
    });
    L.marker(depotPos, { icon: depotIcon, zIndexOffset: 200 })
      .bindTooltip(
        `<div style="font-weight:700;font-size:12px;">${depot.name || 'Central Municipal Depot'}</div><div style="font-size:11px;color:#667085;">Dispatch Hub</div>`,
        { direction: 'top', className: 'gmap-tooltip', offset: [0, -14] }
      )
      .addTo(group);

    visibleBins.forEach((bin) => {
      const stopOrder = stopOrderMap.get(bin.id);
      const isSelected = selectedBinId === bin.id;
      const meta = STATUS_META[bin.status] || STATUS_META.partially_filled;

      const pos =
        mapMode === 'satellite'
          ? [bin.lat, bin.lng]
          : xyToMapCoords(bin.x, bin.y);

      const icon = L.divIcon({
        className: 'gmap-div-icon',
        html: buildPinHtml(bin, stopOrder, isSelected),
        iconSize: [36, 36],
        iconAnchor: [0, 0],
      });

      const marker = L.marker(pos, {
        icon,
        zIndexOffset: stopOrder ? 400 - stopOrder : 100,
      });

      const etaText =
        bin.prediction?.hoursToOverflow === 0
          ? 'Overflowing Now'
          : `Overflow in ${bin.prediction?.hoursToOverflow}h`;

      marker.bindTooltip(
        `
          <div style="min-width:175px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px;">
              <strong style="font-size:12px;">${bin.id} · ${bin.location}</strong>
              <span style="font-size:10px;font-weight:700;color:${meta.color};">${bin.fillPct}%</span>
            </div>
            <div style="font-size:11px;color:#5C647B;">
              HC-SR04: <b>${bin.distanceCm} cm</b> · ${etaText}
            </div>
            <div style="font-size:10px;color:#6C47FF;font-weight:600;margin-top:3px;">
              Click pin to inspect ESP32 sensor →
            </div>
          </div>
        `,
        { direction: 'top', className: 'gmap-tooltip', offset: [0, -18] }
      );

      marker.on('click', () => onSelectBin?.(bin));
      marker.addTo(group);
    });
  }, [visibleBins, depot, stopOrderMap, selectedBinId, onSelectBin, mapMode]);

  // Render Live Garbage Truck Marker
  useEffect(() => {
    const group = truckGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!activeTruck) return;
    const pos =
      mapMode === 'satellite'
        ? [
            activeTruck.lat ?? depot.lat,
            activeTruck.lng ?? depot.lng,
          ]
        : xyToMapCoords(
            activeTruck.x ?? depot.x,
            activeTruck.y ?? depot.y
          );

    const truckIcon = L.divIcon({
      className: 'gmap-div-icon',
      html: buildTruckHtml(activeTruck),
      iconSize: [52, 54],
      iconAnchor: [0, 0],
    });

    L.marker(pos, { icon: truckIcon, zIndexOffset: 900 }).addTo(group);
  }, [activeTruck, depot, mapMode]);

  function handleRecenter() {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (mapMode === 'satellite') {
      const pts = bins.map((b) => [b.lat, b.lng]);
      if (depot?.lat && depot?.lng) pts.push([depot.lat, depot.lng]);
      if (pts.length) map.fitBounds(pts, { padding: [36, 36], maxZoom: 15 });
    } else {
      map.fitBounds(VIEW_BOUNDS);
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: 'All' },
            { id: 'empty', label: 'Empty' },
            { id: 'partially_filled', label: 'Partial' },
            { id: 'nearly_full', label: 'Almost Full' },
            { id: 'overflowing', label: 'Overflowing' },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setFilter(pill.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                filter === pill.id
                  ? 'bg-[#6C47FF] text-white shadow-sm shadow-purple-500/25'
                  : 'bg-[#F3F4FA] text-[#5C647B] hover:bg-[#E9EBF5]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {showRoute && route?.stops?.length > 0 && (
          <span className="text-[11px] font-semibold text-[#6C47FF] flex items-center gap-1">
            <Navigation className="w-3 h-3" />
            Optimized route · {route.stops.length} stops
          </span>
        )}
      </div>

      {/* Map Container */}
      <div
        className={`relative w-full rounded-2xl overflow-hidden border border-[#DCE1EE] shadow-inner ${
          compact ? 'h-[450px] flex-1 min-h-[430px]' : 'h-[620px]'
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Top-Left Live Truck Status Pill */}
        {activeTruck && (
          <div className="absolute left-3 top-3 z-[400] bg-white/95 backdrop-blur px-3 py-1.5 rounded-full border border-[#E2E5F0] shadow-md flex items-center gap-2 text-xs">
            <Truck className="w-3.5 h-3.5 text-[#6C47FF]" />
            <span className="font-bold text-[#181B2A]">{activeTruck.name}</span>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold ${
                activeTruck.status === 'en_route'
                  ? 'bg-purple-100 text-purple-700 animate-pulse'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {activeTruck.status === 'en_route'
                ? `Collecting ${activeTruck.collectedInRun}/${activeTruck.activeStops?.length || 0}`
                : 'Ready at Depot'}
            </span>
          </div>
        )}

        {/* Bottom-Left Map / Satellite Toggle */}
        <button
          onClick={() =>
            setMapMode((m) => (m === 'custom' ? 'satellite' : 'custom'))
          }
          className="absolute left-3 bottom-3 z-[400] bg-white/95 hover:bg-white border-2 border-white rounded-xl shadow-lg overflow-hidden flex items-center gap-2 pr-3 cursor-pointer"
          title="Switch between City Map and Satellite view"
        >
          <div
            className={`w-10 h-10 flex items-center justify-center ${
              mapMode === 'custom'
                ? 'bg-gradient-to-br from-emerald-700 via-slate-700 to-sky-800 text-white'
                : 'bg-gradient-to-br from-[#F4F6F9] via-[#BBE5B9] to-[#93D5FA] text-[#181B2A]'
            }`}
          >
            <Layers className="w-4 h-4" />
          </div>
          <div className="text-left leading-tight">
            <div className="text-[11px] font-bold text-[#181B2A]">
              {mapMode === 'custom' ? 'Satellite' : 'City Map'}
            </div>
            <div className="text-[9px] text-[#7D859B]">Layer</div>
          </div>
        </button>

        {/* Bottom-Right Zoom & Recenter Stack */}
        <div className="absolute right-3 bottom-3 z-[400] flex flex-col gap-2">
          <button
            onClick={handleRecenter}
            className="w-9 h-9 rounded-xl bg-white/95 hover:bg-white border border-[#DCE1EE] shadow-md flex items-center justify-center text-[#374151] cursor-pointer"
            title="Recenter map"
          >
            <LocateFixed className="w-4 h-4 text-[#6C47FF]" />
          </button>
          <div className="bg-white/95 border border-[#DCE1EE] rounded-xl shadow-md flex flex-col overflow-hidden">
            <button
              onClick={() => mapInstanceRef.current?.zoomIn(0.5)}
              className="w-9 h-9 hover:bg-[#F3F4FA] flex items-center justify-center text-[#374151] border-b border-[#ECEEF5] cursor-pointer"
              title="Zoom in"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={() => mapInstanceRef.current?.zoomOut(0.5)}
              className="w-9 h-9 hover:bg-[#F3F4FA] flex items-center justify-center text-[#374151] cursor-pointer"
              title="Zoom out"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-[#5C647B]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            Empty (&lt;20%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Partial (20–69%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Almost Full (70–89%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            Overflowing (90%+)
          </span>
        </div>
        <span className="text-[11px] text-[#7D859B]">
          Drag to pan · Scroll to zoom · Click any pin
        </span>
      </div>
    </div>
  );
}
