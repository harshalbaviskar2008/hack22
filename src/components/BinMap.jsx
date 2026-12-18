import { useState } from 'react';
import { Plus, Minus, Truck, RotateCcw, Cpu, Navigation } from 'lucide-react';
import { STATUS_META } from '../utils/format';
import {
  ROAD_NODES,
  ROAD_EDGES,
  DEPOT_NODE,
  buildFullRoadTrack,
} from '../../shared/cityGraph.mjs';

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
  const [zoom, setZoom] = useState(1);
  const [hoveredBin, setHoveredBin] = useState(null);

  const filter = controlledFilter ?? internalFilter;
  const setFilter = onChangeFilter ?? setInternalFilter;

  const stopOrderMap = new Map();
  if (route?.stops) {
    route.stops.forEach((s) => stopOrderMap.set(s.binId, s.order));
  }

  const visibleBins = bins.filter((b) => {
    if (filter === 'all') return true;
    return b.status === filter;
  });

  const activeTruck = trucks.find((t) => t.status === 'en_route') || trucks[0];

  // Build street-snapped waypoints for the route track
  const roadTrack =
    route?.roadTrack?.waypoints?.length > 1
      ? route.roadTrack
      : route?.stops?.length > 0
      ? buildFullRoadTrack(depot.roadNodeId || 'n_depot', route.stops)
      : { waypoints: [], stopIndices: [] };

  const waypoints = roadTrack.waypoints || [];
  const fullTrackPoints =
    showRoute && waypoints.length > 1
      ? waypoints.map((p) => `${p.x},${p.y}`).join(' ')
      : '';

  // Split completed vs remaining track when truck is driving along the route
  let completedPoints = '';
  let remainingPoints = fullTrackPoints;
  if (
    showRoute &&
    activeTruck?.status === 'en_route' &&
    activeTruck.activeWaypoints?.length > 1 &&
    activeTruck.activeWaypointIndex >= 0
  ) {
    const awp = activeTruck.activeWaypoints;
    const idx = Math.min(awp.length - 1, activeTruck.activeWaypointIndex);
    completedPoints = awp
      .slice(0, idx + 1)
      .map((p) => `${p.x},${p.y}`)
      .join(' ');
    remainingPoints = awp
      .slice(idx)
      .map((p) => `${p.x},${p.y}`)
      .join(' ');
  }

  const truckAngle = activeTruck?.headingDeg || 0;
  const flipTruck = Math.abs(truckAngle) > 90;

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
            Street-routed · {route.stops.length} stops
          </span>
        )}
      </div>

      {/* Stylized City Road-Network Map */}
      <div
        className={`relative w-full rounded-2xl overflow-hidden border border-[#E5E8F2] bg-[#ECEFF6] select-none ${
          compact ? 'h-[325px]' : 'h-[490px]'
        }`}
      >
        <div
          className="w-full h-full transition-transform duration-300 ease-out origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 1000 620"
            className="w-full h-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* City Base Land */}
            <rect x="0" y="0" width="1000" height="620" fill="#EAEFF6" />

            {/* Subtle Urban Building Footprints */}
            <g fill="#E0E5F0" opacity="0.72">
              <rect x="175" y="140" width="115" height="62" rx="10" />
              <rect x="360" y="140" width="125" height="62" rx="10" />
              <rect x="175" y="268" width="115" height="78" rx="10" />
              <rect x="360" y="268" width="125" height="78" rx="10" />
              <rect x="555" y="268" width="108" height="78" rx="10" />
              <rect x="555" y="405" width="108" height="76" rx="10" />
              <rect x="730" y="410" width="85" height="72" rx="10" />
              <rect x="175" y="410" width="110" height="70" rx="10" />
            </g>

            {/* City Parks & Green Zones */}
            <ellipse cx="620" cy="128" rx="128" ry="62" fill="#D2EBD7" opacity="0.92" />
            <ellipse cx="785" cy="175" rx="68" ry="44" fill="#CBE7D1" opacity="0.85" />
            <rect x="85" y="280" width="42" height="125" rx="18" fill="#D5EDD9" opacity="0.8" />
            <ellipse cx="445" cy="545" rx="95" ry="36" fill="#D6EEDB" opacity="0.75" />

            {/* Lake & River Ribbon */}
            <path
              d="M 925 -15 C 905 140, 955 280, 920 445 C 900 535, 930 595, 950 635"
              fill="none"
              stroke="#C2DDF8"
              strokeWidth="42"
              strokeLinecap="round"
            />
            <ellipse cx="935" cy="215" rx="46" ry="72" fill="#C7E1FA" opacity="0.9" />

            {/* City Street Network (Casing + Road Surface) */}
            <g stroke="#DCE1EC" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
              {ROAD_EDGES.map(([a, b]) => (
                <line
                  key={`c-${a}-${b}`}
                  x1={ROAD_NODES[a].x}
                  y1={ROAD_NODES[a].y}
                  x2={ROAD_NODES[b].x}
                  y2={ROAD_NODES[b].y}
                />
              ))}
            </g>
            <g stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
              {ROAD_EDGES.map(([a, b]) => (
                <line
                  key={`r-${a}-${b}`}
                  x1={ROAD_NODES[a].x}
                  y1={ROAD_NODES[a].y}
                  x2={ROAD_NODES[b].x}
                  y2={ROAD_NODES[b].y}
                />
              ))}
            </g>

            {/* Civic Circle Roundabout */}
            <circle cx={ROAD_NODES.n_circle.x} cy={ROAD_NODES.n_circle.y} r="20" fill="#FFFFFF" stroke="#DCE1EC" strokeWidth="3" />
            <circle cx={ROAD_NODES.n_circle.x} cy={ROAD_NODES.n_circle.y} r="9" fill="#D5EDD9" />

            {/* District Labels */}
            <g fill="#8B94AD" fontSize="12" fontWeight="700" opacity="0.82">
              <text x="582" y="128">CENTRAL PARK</text>
              <text x="572" y="212">MARKET AREA</text>
              <text x="195" y="452">RIVERSIDE ST.</text>
              <text x="275" y="88">STATION ROAD</text>
              <text x="735" y="388">BUS DEPOT</text>
              <text x="88" y="198">SCHOOL LN</text>
              <text x="805" y="255">LAKE VIEW</text>
            </g>

            {/* Street-Snapped Optimized Collection Track */}
            {showRoute && remainingPoints && (
              <>
                <polyline
                  points={remainingPoints}
                  fill="none"
                  stroke="#6C47FF"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.16"
                />
                <polyline
                  points={remainingPoints}
                  fill="none"
                  stroke="#6C47FF"
                  strokeWidth="4"
                  strokeDasharray="10 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                />
              </>
            )}

            {/* Completed Green Track behind Truck */}
            {showRoute && completedPoints && (
              <polyline
                points={completedPoints}
                fill="none"
                stroke="#10B981"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.88"
              />
            )}

            {/* Municipal Depot Badge */}
            <g transform={`translate(${depot.x}, ${depot.y})`}>
              <circle r="15" fill="#FFFFFF" stroke="#6C47FF" strokeWidth="3.5" />
              <rect x="-5" y="-5" width="10" height="10" rx="2.5" fill="#6C47FF" />
              <text
                y="27"
                textAnchor="middle"
                fill="#5A39E8"
                fontSize="10"
                fontWeight="800"
              >
                DEPOT
              </text>
            </g>

            {/* 12 Smart Dustbins + Street Connector Ticks */}
            {visibleBins.map((bin) => {
              const roadNode = ROAD_NODES[bin.roadNodeId];
              const meta =
                STATUS_META[bin.status] || STATUS_META.partially_filled;
              const stopOrder = stopOrderMap.get(bin.id);
              const isSelected = selectedBinId === bin.id;

              return (
                <g
                  key={bin.id}
                  className="cursor-pointer"
                  onClick={() => onSelectBin?.(bin)}
                  onMouseEnter={() => setHoveredBin(bin)}
                  onMouseLeave={() => setHoveredBin(null)}
                >
                  {/* Connector line snapping bin to its street intersection */}
                  {roadNode && (
                    <line
                      x1={roadNode.x}
                      y1={roadNode.y}
                      x2={bin.x}
                      y2={bin.y}
                      stroke={meta.color}
                      strokeWidth="2"
                      strokeDasharray="3 2"
                      opacity="0.55"
                    />
                  )}

                  <g transform={`translate(${bin.x}, ${bin.y})`}>
                    {bin.status === 'overflowing' && (
                      <circle
                        r="22"
                        fill={meta.color}
                        opacity="0.24"
                        className="animate-pulse-ring"
                      />
                    )}
                    {isSelected && (
                      <circle
                        r="22"
                        fill="none"
                        stroke="#6C47FF"
                        strokeWidth="3"
                      />
                    )}

                    {/* Outer Marker */}
                    <circle
                      r={stopOrder ? 15 : 12}
                      fill={meta.color}
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    />

                    {stopOrder ? (
                      <text
                        textAnchor="middle"
                        dy="4.5"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="800"
                      >
                        {stopOrder}
                      </text>
                    ) : (
                      <circle r="4" fill="#FFFFFF" />
                    )}

                    {/* Bin ID Mini Tag */}
                    <g transform="translate(0, 22)">
                      <rect
                        x="-22"
                        y="-7"
                        width="44"
                        height="14"
                        rx="7"
                        fill="#FFFFFF"
                        stroke="#E3E7F2"
                        strokeWidth="1"
                      />
                      <text
                        textAnchor="middle"
                        dy="3"
                        fill="#23283D"
                        fontSize="9"
                        fontWeight="700"
                      >
                        {bin.id}
                      </text>
                    </g>

                    {/* Wokwi Live Indicator */}
                    {bin.sensorSource === 'wokwi-live' && (
                      <circle
                        cx="12"
                        cy="-12"
                        r="5"
                        fill="#10B981"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                </g>
              );
            })}

            {/* Vector Garbage Truck following Street Track */}
            {activeTruck && (
              <g
                transform={`translate(${activeTruck.x}, ${activeTruck.y})`}
                style={{ transition: 'transform 0.55s linear' }}
              >
                <circle r="24" fill="#6C47FF" opacity="0.16" />
                <g
                  transform={`rotate(${flipTruck ? truckAngle + 180 : truckAngle}) scale(${
                    flipTruck ? -1 : 1
                  }, 1)`}
                >
                  {/* Truck shadow */}
                  <rect
                    x="-19"
                    y="-11"
                    width="38"
                    height="22"
                    rx="7"
                    fill="#6C47FF"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  {/* Compactor Body */}
                  <rect x="-15" y="-7" width="19" height="14" rx="2.5" fill="#FFFFFF" opacity="0.92" />
                  {/* Cab */}
                  <path
                    d="M 6 -6 L 14 -6 L 16 -1 L 16 7 L 6 7 Z"
                    fill="#EDE8FF"
                  />
                  {/* Windshield */}
                  <rect x="9" y="-4" width="5" height="5" rx="1" fill="#6C47FF" />
                  {/* Wheels */}
                  <circle cx="-9" cy="10" r="3" fill="#181B2A" stroke="#FFFFFF" strokeWidth="1" />
                  <circle cx="10" cy="10" r="3" fill="#181B2A" stroke="#FFFFFF" strokeWidth="1" />
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Zoom Controls */}
        <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.min(1.55, Number((z + 0.15).toFixed(2))))}
            className="w-8 h-8 rounded-full bg-white/95 border border-[#E2E5F0] shadow-sm flex items-center justify-center text-[#454D66] hover:bg-white cursor-pointer"
            title="Zoom in"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="w-8 h-8 rounded-full bg-white/95 border border-[#E2E5F0] shadow-sm flex items-center justify-center text-[#454D66] hover:bg-white cursor-pointer"
            title="Zoom out"
          >
            <Minus className="w-4 h-4" />
          </button>
          {zoom !== 1 && (
            <button
              onClick={() => setZoom(1)}
              className="w-8 h-8 rounded-full bg-white/95 border border-[#E2E5F0] shadow-sm flex items-center justify-center text-[#454D66] hover:bg-white cursor-pointer"
              title="Reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Active Truck Status Pill */}
        {activeTruck && (
          <div className="absolute left-3 top-3 bg-white/95 backdrop-blur px-3 py-1.5 rounded-full border border-[#E6E9F2] shadow-sm flex items-center gap-2 text-xs">
            <Truck className="w-3.5 h-3.5 text-[#6C47FF]" />
            <span className="font-semibold text-[#181B2A]">
              {activeTruck.name}
            </span>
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

        {/* Hover Tooltip */}
        {hoveredBin && (
          <div className="absolute left-3 bottom-3 bg-white/98 backdrop-blur border border-[#E2E5F0] rounded-2xl p-3 shadow-lg max-w-[250px] pointer-events-none">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold text-xs text-[#181B2A]">
                {hoveredBin.id} · {hoveredBin.location}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  STATUS_META[hoveredBin.status]?.bg
                } ${STATUS_META[hoveredBin.status]?.text}`}
              >
                {hoveredBin.fillPct}%
              </span>
            </div>
            <div className="text-[11px] text-[#667085] space-y-0.5">
              <div className="flex items-center gap-1">
                <Cpu className="w-3 h-3 text-[#6C47FF]" />
                <span>
                  HC-SR04: {hoveredBin.distanceCm} cm ·{' '}
                  {hoveredBin.sensorSource === 'wokwi-live'
                    ? 'Wokwi Live'
                    : 'Virtual ESP32'}
                </span>
              </div>
              <div>
                Rate: +{hoveredBin.prediction?.ratePerHour}%/hr · Overflow ETA:{' '}
                <span className="font-semibold text-[#181B2A]">
                  {hoveredBin.prediction?.hoursToOverflow === 0
                    ? 'Now'
                    : `${hoveredBin.prediction?.hoursToOverflow} hrs`}
                </span>
              </div>
              <div className="text-[#6C47FF] font-medium pt-0.5">
                Click bin to adjust sensor / inspect →
              </div>
            </div>
          </div>
        )}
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
          Dashed purple = optimized street track
        </span>
      </div>
    </div>
  );
}
