import { useState, useEffect, useCallback, useMemo } from 'react';
import { MapPin, Clock, Settings as SettingsIcon, Search } from 'lucide-react';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import BinMap from './components/BinMap';
import RoutesView from './components/RoutesView';
import {
  HistoryView,
  AlertsView,
  ReportsView,
} from './components/HistoryAlertsReports';
import Esp32WokwiLab from './components/Esp32WokwiLab';
import SettingsView from './components/SettingsView';
import BinSensorModal from './components/BinSensorModal';
import { STATUS_META, apiPost } from './utils/format';

const PAGE_TITLES = {
  dashboard: {
    title: 'Waste Collection',
    subtitle: 'Real-time bin monitoring for a cleaner city',
  },
  map: {
    title: 'Live City Bin Map',
    subtitle: 'Interactive spatial view of all ESP32 smart dustbins',
  },
  routes: {
    title: 'Collection Routes',
    subtitle: 'Priority-driven route optimization & live truck dispatch',
  },
  history: {
    title: 'Collection History',
    subtitle: 'Audit completed collection runs and efficiency gains',
  },
  alerts: {
    title: 'Overflow & Capacity Alerts',
    subtitle: 'Automated notifications for bins needing urgent collection',
  },
  reports: {
    title: 'Analytics & Reports',
    subtitle: 'Waste generation patterns, forecasts & municipal exports',
  },
  wokwi: {
    title: 'ESP32 & Wokwi Sensor Lab',
    subtitle: 'Per-dustbin HC-SR04 ultrasonic simulation & Wokwi hardware bridge',
  },
  settings: {
    title: 'System Settings',
    subtitle: 'Configure simulation speed, thresholds & deploy new nodes',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [zone, setZone] = useState('All Zones');
  const [rawSnapshot, setRawSnapshot] = useState(null);
  const [selectedBinId, setSelectedBinId] = useState(null);
  const [nowClock, setNowClock] = useState(new Date());
  const [mapSearch, setMapSearch] = useState('');

  const fetchState = useCallback(async (selectedZone = zone) => {
    try {
      const res = await fetch(
        `/api/state?zone=${encodeURIComponent(selectedZone)}`
      );
      if (res.ok) {
        const data = await res.json();
        setRawSnapshot(data);
      }
    } catch {
      // ignore transient network error
    }
  }, [zone]);

  useEffect(() => {
    fetchState(zone);
  }, [zone, fetchState]);

  // WebSocket live subscription
  useEffect(() => {
    let ws;
    let reconnectTimer;
    let closed = false;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'snapshot' && msg.data) {
            setRawSnapshot(msg.data);
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        if (!closed) {
          reconnectTimer = setTimeout(connect, 2500);
        }
      };
    }

    connect();
    return () => {
      closed = true;
      clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, []);

  // Clock tick
  useEffect(() => {
    const id = setInterval(() => setNowClock(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  // Derive zone-filtered snapshot when WebSocket pushes All Zones data
  const snapshot = useMemo(() => {
    if (!rawSnapshot) return null;
    if (!zone || zone === 'All Zones') return rawSnapshot;

    const bins = (rawSnapshot.bins || []).filter((b) => b.zone === zone);
    const counts = {
      empty: 0,
      partially_filled: 0,
      nearly_full: 0,
      overflowing: 0,
    };
    for (const b of bins) counts[b.status] += 1;

    const activeAlerts = (rawSnapshot.activeAlerts || []).filter(
      (a) => a.zone === zone
    );
    const priorityBins = [...bins].sort(
      (a, b) => b.priorityScore - a.priorityScore || b.fillPct - a.fillPct
    );

    return {
      ...rawSnapshot,
      bins,
      priorityBins,
      activeAlerts,
      analytics: {
        ...rawSnapshot.analytics,
        totalBins: bins.length,
        normalCount: counts.empty + counts.partially_filled,
        counts,
        avgFillPct: bins.length
          ? Math.round(bins.reduce((s, b) => s + b.fillPct, 0) / bins.length)
          : 0,
        activeAlertsCount: activeAlerts.length,
      },
    };
  }, [rawSnapshot, zone]);

  const selectedBin = useMemo(() => {
    if (!selectedBinId || !rawSnapshot?.bins) return null;
    return rawSnapshot.bins.find((b) => b.id === selectedBinId) || null;
  }, [selectedBinId, rawSnapshot]);

  async function handleToggleSimulation() {
    const running = !(rawSnapshot?.settings?.simulationRunning ?? true);
    await apiPost('/api/settings', { simulationRunning: running });
    fetchState(zone);
  }

  const headerInfo = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;

  return (
    <div className="min-h-screen flex bg-[#F5F6FA] text-[#181B2A]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        analytics={snapshot?.analytics}
        settings={snapshot?.settings}
        lastUpdated={snapshot?.timestamp}
        onToggleSimulation={handleToggleSimulation}
      />

      <main className="flex-1 min-w-0 p-5 lg:p-7 overflow-y-auto">
        {/* Top Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-1 h-9 rounded-full smartbin-gradient hidden sm:block" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#181B2A]">
                {headerInfo.title}
              </h1>
              <p className="text-xs text-[#7D859B] mt-0.5">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Zone Selector */}
            <div className="bg-white border border-[#ECEEF5] rounded-full px-3.5 py-2 flex items-center gap-2 shadow-xs">
              <MapPin className="w-4 h-4 text-[#6C47FF]" />
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#181B2A] focus:outline-none cursor-pointer pr-1"
              >
                <option value="All Zones">All Zones</option>
                {(rawSnapshot?.zones || []).map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            {/* Clock + Settings Pill */}
            <div className="bg-white border border-[#ECEEF5] rounded-full pl-3.5 pr-1.5 py-1.5 flex items-center gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#7D859B]" />
                <div className="leading-tight">
                  <div className="text-xs font-bold text-[#181B2A]">
                    {nowClock.toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </div>
                  <div className="text-[10px] text-[#7D859B]">
                    {nowClock.toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('settings')}
                className="w-8 h-8 rounded-full bg-[#F4F5FA] hover:bg-[#E7E9F5] flex items-center justify-center text-[#454D66] cursor-pointer"
                title="Settings"
              >
                <SettingsIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Active View Content */}
        {!snapshot ? (
          <div className="smartbin-card p-16 text-center text-sm text-[#7D859B]">
            Connecting to SmartBin IoT telemetry stream...
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                snapshot={snapshot}
                onSelectBin={(bin) => setSelectedBinId(bin.id)}
                onNavigate={setActiveTab}
                onDispatchRoute={() => setActiveTab('routes')}
              />
            )}

            {activeTab === 'map' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 smartbin-card p-5">
                  <BinMap
                    bins={snapshot.bins}
                    route={snapshot.route}
                    depot={snapshot.depot}
                    trucks={snapshot.trucks}
                    selectedBinId={selectedBinId}
                    onSelectBin={(bin) => setSelectedBinId(bin.id)}
                  />
                </div>
                <div className="lg:col-span-4 smartbin-card p-5 flex flex-col">
                  <div className="relative mb-3">
                    <Search className="w-4 h-4 text-[#7D859B] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search bin ID or street..."
                      value={mapSearch}
                      onChange={(e) => setMapSearch(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE0EE] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#6C47FF]"
                    />
                  </div>
                  <div className="space-y-2 overflow-y-auto max-h-[470px] pr-1">
                    {snapshot.bins
                      .filter(
                        (b) =>
                          b.id
                            .toLowerCase()
                            .includes(mapSearch.toLowerCase()) ||
                          b.location
                            .toLowerCase()
                            .includes(mapSearch.toLowerCase())
                      )
                      .map((b) => {
                        const meta =
                          STATUS_META[b.status] || STATUS_META.partially_filled;
                        return (
                          <button
                            key={b.id}
                            onClick={() => setSelectedBinId(b.id)}
                            className="w-full text-left p-3 rounded-2xl bg-[#FAFBFD] hover:bg-[#F3F4FA] border border-[#ECEEF5] flex items-center justify-between cursor-pointer"
                          >
                            <div>
                              <div className="font-bold text-xs text-[#181B2A]">
                                {b.id} · {b.location}
                              </div>
                              <div className="text-[11px] text-[#7D859B]">
                                {b.deviceId} · {b.distanceCm} cm · ETA{' '}
                                {b.prediction?.hoursToOverflow}h
                              </div>
                            </div>
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${meta.bg} ${meta.text}`}
                            >
                              {b.fillPct}%
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'routes' && (
              <RoutesView
                snapshot={snapshot}
                zone={zone}
                onSelectBin={(bin) => setSelectedBinId(bin.id)}
                onRefresh={() => fetchState(zone)}
              />
            )}

            {activeTab === 'history' && <HistoryView snapshot={snapshot} />}

            {activeTab === 'alerts' && (
              <AlertsView
                snapshot={snapshot}
                onSelectBin={(bin) => setSelectedBinId(bin.id)}
                onRefresh={() => fetchState(zone)}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                snapshot={snapshot}
                onSelectBin={(bin) => setSelectedBinId(bin.id)}
              />
            )}

            {activeTab === 'wokwi' && (
              <Esp32WokwiLab
                snapshot={snapshot}
                onSelectBin={(bin) => setSelectedBinId(bin.id)}
                onRefresh={() => fetchState(zone)}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                snapshot={snapshot}
                onRefresh={() => fetchState(zone)}
              />
            )}
          </>
        )}
      </main>

      {/* Per-Bin ESP32 Sensor & Prediction Modal */}
      {selectedBin && (
        <BinSensorModal
          bin={selectedBin}
          onClose={() => setSelectedBinId(null)}
          onRefresh={() => fetchState(zone)}
        />
      )}
    </div>
  );
}
