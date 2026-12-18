import { useState } from 'react';
import { Plus, Minus, Truck, RotateCcw, Cpu } from 'lucide-react';
import { STATUS_META } from '../utils/format';

export default function BinMap({
  bins = [],
  route = null,
  depot = { x: 41, y: 44, name: 'Central Depot' },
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

  const polylinePoints =
    showRoute && route?.polyline?.length > 1
      ? route.polyline.map((p) => `${p.x * 10},${p.y * 6}`).join(' ')
      : '';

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
      </div>

      {/* Stylized Interactive City Map */}
      <div
        className={`relative w-full rounded-2xl overflow-hidden border border-[#E6E9F2] bg-[#EFF2F8] select-none ${
          compact ? 'h-[310px]' : 'h-[470px]'
        }`}
      >
        <div
          className="w-full h-full transition-transform duration-300 ease-out origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 1000 600"
            className="w-full h-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Base Blocks */}
            <rect x="0" y="0" width="1000" height="600" fill="#EEF1F7" />

            {/* City Parks */}
            <ellipse cx="670" cy="145" rx="115" ry="68" fill="#D5EDD9" opacity="0.85" />
            <ellipse cx="830" cy="240" rx="68" ry="85" fill="#CFE9D5" opacity="0.8" />
            <rect x="110" y="345" width="130" height="90" rx="28" fill="#D9EEDC" opacity="0.7" />
            <ellipse cx="520" cy="480" rx="95" ry="45" fill="#D8EEDD" opacity="0.6" />

            {/* River / Lake Ribbon */}
            <path
              d="M 885 -10 C 860 150, 920 300, 880 460 C 860 540, 895 585, 920 620"
              fill="none"
              stroke="#C9E2F8"
              strokeWidth="36"
              strokeLinecap="round"
            />

            {/* Arterial Streets */}
            <g stroke="#FFFFFF" strokeLinecap="round" opacity="0.92">
              <line x1="0" y1="115" x2="1000" y2="115" strokeWidth="14" />
              <line x1="0" y1="245" x2="1000" y2="255" strokeWidth="16" />
              <line x1="0" y1="395" x2="1000" y2="390" strokeWidth="14" />
              <line x1="0" y1="510" x2="1000" y2="515" strokeWidth="11" />

              <line x1="165" y1="0" x2="160" y2="600" strokeWidth="13" />
              <line x1="345" y1="0" x2="355" y2="600" strokeWidth="16" />
              <line x1="540" y1="0" x2="535" y2="600" strokeWidth="14" />
              <line x1="740" y1="0" x2="750" y2="600" strokeWidth="15" />

              {/* Diagonal Cross-Road */}
              <path
                d="M 165 245 Q 410 265 540 395 T 880 450"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="12"
              />
            </g>

            {/* Zone Subtle Labels */}
            <g fill="#959DB4" fontSize="14" fontWeight="600" opacity="0.65">
              <text x="615" y="138">Central Park</text>
              <text x="580" y="295">Market Area</text>
              <text x="190" y="475">Riverside St.</text>
              <text x="310" y="88">Station Road</text>
              <text x="720" y="370">Bus Depot</text>
              <text x="105" y="185">School Lane</text>
            </g>

            {/* Optimized Collection Route Polyline */}
            {polylinePoints && (
              <>
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#6C47FF"
                  strokeWidth="4.5"
                  strokeDasharray="10 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.8"
                />
              </>
            )}

            {/* Depot Marker */}
            <g transform={`translate(${depot.x * 10}, ${depot.y * 6})`}>
              <circle r="14" fill="#FFFFFF" stroke="#6C47FF" strokeWidth="3" />
              <circle r="5" fill="#6C47FF" />
            </g>

            {/* Bin Markers */}
            {visibleBins.map((bin) => {
              const cx = bin.x * 10;
              const cy = bin.y * 6;
              const stopOrder = stopOrderMap.get(bin.id);
              const meta = STATUS_META[bin.status] || STATUS_META.partially_filled;
              const isSelected = selectedBinId === bin.id;
              const isPriorityPin = stopOrder !== undefined || bin.fillPct >= 75;

              return (
                <g
                  key={bin.id}
                  transform={`translate(${cx}, ${cy})`}
                  className="cursor-pointer"
                  onClick={() => onSelectBin?.(bin)}
                  onMouseEnter={() => setHoveredBin(bin)}
                  onMouseLeave={() => setHoveredBin(null)}
                >
                  {bin.status === 'overflowing' && (
                    <circle
                      r="20"
                      fill={meta.color}
                      opacity="0.22"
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

                  {isPriorityPin ? (
                    <>
                      <circle
                        r={stopOrder ? 16 : 13}
                        fill={meta.color}
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                      {stopOrder ? (
                        <text
                          textAnchor="middle"
                          dy="4.5"
                          fill="#FFFFFF"
                          fontSize="13"
                          fontWeight="700"
                        >
                          {stopOrder}
                        </text>
                      ) : (
                        <circle r="4" fill="#FFFFFF" />
                      )}
                    </>
                  ) : (
                    <circle
                      r="8.5"
                      fill={meta.color}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                  )}

                  {/* Wokwi Live Hardware Badge Dot */}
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
              );
            })}

            {/* Active Truck Marker */}
            {activeTruck && (
              <g
                transform={`translate(${activeTruck.x * 10}, ${activeTruck.y * 6})`}
                style={{ transition: 'transform 0.7s ease-in-out' }}
              >
                <circle r="22" fill="#6C47FF" opacity="0.18" />
                <rect
                  x="-17"
                  y="-17"
                  width="34"
                  height="34"
                  rx="11"
                  fill="#6C47FF"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <text
                  textAnchor="middle"
                  dy="4"
                  fill="#FFFFFF"
                  fontSize="11"
                  fontWeight="700"
                >
                  {activeTruck.id}
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Zoom Controls */}
        <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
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
                : 'Standby at Depot'}
            </span>
          </div>
        )}

        {/* Hover Tooltip */}
        {hoveredBin && (
          <div className="absolute left-3 bottom-3 bg-white/98 backdrop-blur border border-[#E2E5F0] rounded-2xl p-3 shadow-lg max-w-[240px] pointer-events-none">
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
                Overflow ETA:{' '}
                <span className="font-semibold text-[#181B2A]">
                  {hoveredBin.prediction?.hoursToOverflow === 0
                    ? 'Now'
                    : `${hoveredBin.prediction?.hoursToOverflow} hrs`}
                </span>
              </div>
              <div className="text-[#6C47FF] font-medium pt-0.5">
                Click bin to inspect ESP32 sensor →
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
          Click any bin to open ESP32 sensor twin
        </span>
      </div>
    </div>
  );
}
