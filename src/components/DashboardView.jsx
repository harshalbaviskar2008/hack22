import {
  Trash2,
  CheckCircle2,
  Gauge,
  AlertTriangle,
  Truck,
  Bell,
  ArrowRight,
  Flag,
  Clock,
  Cpu,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import BinMap from './BinMap';
import { STATUS_META, timeAgo } from '../utils/format';

export default function DashboardView({
  snapshot,
  onSelectBin,
  onNavigate,
  onDispatchRoute,
}) {
  const analytics = snapshot?.analytics || {};
  const counts = analytics.counts || {
    empty: 0,
    partially_filled: 0,
    nearly_full: 0,
    overflowing: 0,
  };
  const total = analytics.totalBins || 1;
  const normalCount = (counts.empty || 0) + (counts.partially_filled || 0);
  const pct = (n) => Math.round((n / total) * 100);

  const donutData = [
    { name: 'Empty', value: counts.empty || 0, color: '#0EA5E9' },
    { name: 'Partially Filled', value: counts.partially_filled || 0, color: '#10B981' },
    { name: 'Almost Full', value: counts.nearly_full || 0, color: '#F59E0B' },
    { name: 'Overflowing', value: counts.overflowing || 0, color: '#EF4444' },
  ];

  const priorityBins = (snapshot?.priorityBins || []).slice(0, 8);
  const activeAlerts = (snapshot?.activeAlerts || []).slice(0, 3);
  const primaryTruck = snapshot?.trucks?.[0];
  const route = snapshot?.route;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left + Center Main Column */}
      <div className="xl:col-span-9 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* KPIs + Donut Stack */}
          <div className="lg:col-span-5 space-y-5">
            {/* 2x2 KPI Grid */}
            <div className="grid grid-cols-2 gap-4">
              {/* Total Bins */}
              <div className="smartbin-card p-4 relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-full bg-purple-100 text-[#6C47FF] flex items-center justify-center">
                    <Trash2 className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#6C47FF] bg-purple-50 px-2 py-0.5 rounded-full">
                    ESP32 Grid
                  </span>
                </div>
                <div className="text-xs font-medium text-[#7D859B]">Total Bins</div>
                <div className="text-3xl font-extrabold text-[#181B2A] mt-0.5">
                  {analytics.totalBins || 0}
                </div>
                <div className="mt-3 pt-2 border-t border-purple-100/70 flex items-center gap-1.5 text-[11px] font-medium text-[#5C647B]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6C47FF]" />
                  All monitored
                </div>
              </div>

              {/* Normal (Empty + Partially Filled) */}
              <div className="smartbin-card p-4 relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
                    {counts.empty} Empty
                  </span>
                </div>
                <div className="text-xs font-medium text-[#7D859B]">
                  Normal (Empty/Partial)
                </div>
                <div className="text-3xl font-extrabold text-[#181B2A] mt-0.5">
                  {normalCount}
                </div>
                <div className="mt-3 pt-2 border-t border-emerald-100/70 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {pct(normalCount)}% of bins ({counts.partially_filled} partial)
                </div>
              </div>

              {/* Almost Full */}
              <div className="smartbin-card p-4 relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Gauge className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-xs font-medium text-[#7D859B]">Almost Full</div>
                <div className="text-3xl font-extrabold text-[#181B2A] mt-0.5">
                  {counts.nearly_full}
                </div>
                <div className="mt-3 pt-2 border-t border-amber-100/70 flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  {pct(counts.nearly_full)}% of bins (70–89%)
                </div>
              </div>

              {/* Overflowing */}
              <div className="smartbin-card p-4 relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-xs font-medium text-[#7D859B]">Overflowing</div>
                <div className="text-3xl font-extrabold text-[#181B2A] mt-0.5">
                  {counts.overflowing}
                </div>
                <div className="mt-3 pt-2 border-t border-rose-100/70 flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  {pct(counts.overflowing)}% of bins (90%+)
                </div>
              </div>
            </div>

            {/* Bin Status Donut Breakdown */}
            <div className="smartbin-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-bold text-[15px] text-[#181B2A]">
                  <Clock className="w-4 h-4 text-[#6C47FF]" />
                  Bin Status
                </div>
                <span className="text-xs text-[#7D859B]">
                  Avg fill {analytics.avgFillPct || 0}%
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative w-32 h-32 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="value"
                        innerRadius={38}
                        outerRadius={54}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {donutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xl font-extrabold text-[#181B2A] leading-none">
                      {analytics.totalBins || 0}
                    </span>
                    <span className="text-[11px] text-[#7D859B]">bins</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2 text-xs">
                  {donutData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <div>
                          <div className="font-semibold text-[#181B2A]">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#7D859B]">
                            {item.value} bins
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-[#181B2A]">
                        {pct(item.value)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Center Interactive Bin Map Card */}
          <div className="lg:col-span-7 smartbin-card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-bold text-[15px] text-[#181B2A]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6C47FF]" />
                Bin Map
              </div>
              {route?.stops?.length > 0 && (
                <span className="text-xs font-medium text-[#6C47FF] bg-purple-50 px-2.5 py-1 rounded-full">
                  Optimized Route · {route.optimizedDistanceKm} km (saves {route.distanceSavedKm} km)
                </span>
              )}
            </div>

            <BinMap
              bins={snapshot?.bins || []}
              route={route}
              depot={snapshot?.depot}
              trucks={snapshot?.trucks || []}
              onSelectBin={onSelectBin}
              compact={true}
            />
          </div>
        </div>

        {/* Bottom Alerts Strip */}
        <div className="smartbin-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#6C47FF]" />
              <span className="font-bold text-[15px] text-[#181B2A]">Alerts</span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600">
                {analytics.activeAlertsCount || 0} need attention
              </span>
            </div>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-[#6C47FF] hover:underline flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeAlerts.length === 0 ? (
            <div className="text-sm text-[#7D859B] py-4 text-center">
              All bins are operating within safe thresholds.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {activeAlerts.map((alert) => {
                const isCrit = alert.severity === 'critical';
                const targetBin = snapshot?.bins?.find((b) => b.id === alert.binId);
                return (
                  <button
                    key={alert.id}
                    onClick={() => targetBin && onSelectBin(targetBin)}
                    className={`text-left rounded-2xl p-3.5 border transition-all hover:shadow-sm cursor-pointer ${
                      isCrit
                        ? 'bg-rose-50/70 border-rose-200/80'
                        : 'bg-amber-50/70 border-amber-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            isCrit
                              ? 'bg-rose-100 text-rose-600'
                              : 'bg-amber-100 text-amber-600'
                          }`}
                        >
                          {isCrit ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <Gauge className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <div>
                          <div className="font-bold text-sm text-[#181B2A]">
                            Bin {alert.binId}
                          </div>
                          <div className="text-xs text-[#5C647B]">
                            {alert.location}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#7D859B]">
                        {timeAgo(alert.createdAt)}
                      </span>
                    </div>
                    <div
                      className={`mt-2.5 text-xs font-semibold ${
                        isCrit ? 'text-rose-700' : 'text-amber-700'
                      }`}
                    >
                      {isCrit ? 'Overflowing' : 'Almost full'} · {alert.fillPct}% full
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Rail: Priority Bins + Truck Dispatch */}
      <div className="xl:col-span-3 smartbin-card p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Flag className="w-4 h-4 text-[#6C47FF]" />
            <h3 className="font-bold text-[15px] text-[#181B2A]">Priority Bins</h3>
          </div>
          <p className="text-xs text-[#7D859B] mb-4">
            Collect these first · Ranked by fill &amp; overflow ETA
          </p>

          <div className="space-y-2.5">
            {priorityBins.map((bin, idx) => {
              const meta = STATUS_META[bin.status] || STATUS_META.partially_filled;
              return (
                <button
                  key={bin.id}
                  onClick={() => onSelectBin(bin)}
                  className="w-full text-left rounded-2xl p-3 bg-[#FAFBFD] hover:bg-[#F3F4FA] border border-[#ECEEF5] transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: meta.color }}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-[#181B2A] flex items-center gap-1.5">
                          <span>{bin.id}</span>
                          {bin.sensorSource === 'wokwi-live' && (
                            <Cpu className="w-3 h-3 text-emerald-600" title="Wokwi Live" />
                          )}
                        </div>
                        <div className="text-[11px] text-[#7D859B] truncate">
                          {bin.location}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className="text-xs font-extrabold"
                        style={{ color: meta.color }}
                      >
                        {bin.fillPct}%
                      </div>
                      <div className="text-[10px] text-[#7D859B]">
                        {bin.prediction?.hoursToOverflow === 0
                          ? 'Now'
                          : `${bin.prediction?.hoursToOverflow}h`}
                      </div>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E7EAF3] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, bin.fillPct)}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Truck Dispatch Card */}
        <div className="mt-5 pt-4 border-t border-[#ECEEF5]">
          <div className="rounded-2xl bg-[#F7F6FE] border border-[#E6E0FC] p-3.5 mb-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E6E0FC] flex items-center justify-center text-[#6C47FF] shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-[#181B2A]">
                {primaryTruck?.name || 'Truck T-07'}
              </div>
              <div className="text-xs text-[#6B7280]">
                {primaryTruck?.status === 'en_route'
                  ? `En route · ${primaryTruck.collectedInRun}/${primaryTruck.activeStops?.length || 0} collected`
                  : `Next run ${primaryTruck?.nextRun || '4:30 PM'} · ${route?.stops?.length || 0} stops`}
              </div>
            </div>
          </div>

          <button
            onClick={onDispatchRoute}
            className="w-full py-3 rounded-2xl smartbin-gradient smartbin-gradient-hover text-white font-semibold text-sm shadow-lg shadow-purple-500/25 transition-all cursor-pointer"
          >
            {primaryTruck?.status === 'en_route' ? 'View Live Run' : 'Plan route'}
          </button>
        </div>
      </div>
    </div>
  );
}
