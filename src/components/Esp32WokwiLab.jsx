import { useState } from 'react';
import {
  Cpu,
  Terminal,
  Waves,
  Send,
  Copy,
  Check,
  Wifi,
  AlertTriangle,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { STATUS_META, apiPost } from '../utils/format';

export default function Esp32WokwiLab({ snapshot, onSelectBin, onRefresh }) {
  const bins = snapshot?.bins || [];
  const [selectedId, setSelectedId] = useState(bins[0]?.id || 'B-104');
  const [testDistance, setTestDistance] = useState(11.5);
  const [sending, setSending] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const selectedBin = bins.find((b) => b.id === selectedId) || bins[0];
  const meta =
    STATUS_META[selectedBin?.status] || STATUS_META.partially_filled;

  const wokwiCode = `// Paste into Wokwi sketch.ino for Bin ${selectedBin?.id || 'B-104'}
const char* BIN_ID = "${selectedBin?.id || 'B-104'}";
const char* SERVER_URL = "http://host.wokwi.internal:3001/api/iot/telemetry";
// Full circuit & firmware are in ./wokwi/diagram.json & ./wokwi/sketch.ino`;

  const curlCmd = `curl -X POST http://localhost:3001/api/iot/telemetry -H "Content-Type: application/json" -d "{\\"binId\\":\\"${selectedBin?.id || 'B-104'}\\",\\"distanceCm\\":${testDistance},\\"source\\":\\"wokwi-live\\"}"`;

  function copyText(key, text) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  async function handleSliderUpdate(val) {
    if (!selectedBin) return;
    setSending(true);
    try {
      await apiPost(`/api/bins/${selectedBin.id}/sensor`, {
        distanceCm: Number(val),
        source: 'virtual-esp32',
      });
      await onRefresh?.();
    } finally {
      setSending(false);
    }
  }

  async function handleSendWokwiTelemetry() {
    if (!selectedBin) return;
    setSending(true);
    try {
      await apiPost('/api/iot/telemetry', {
        binId: selectedBin.id,
        distanceCm: Number(testDistance),
        binHeightCm: selectedBin.binHeightCm || 100,
        rssi: -52,
        tempC: 26.9,
        source: 'wokwi-live',
        rawSerial: `[ESP32-${selectedBin.id}] WOKWI HC-SR04 echo=${testDistance}cm | LED=${testDistance <= 10 ? 'RED' : testDistance <= 30 ? 'YELLOW' : 'GREEN'} | POST /api/iot/telemetry 200 OK`,
      });
      await onRefresh?.();
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="smartbin-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl smartbin-gradient text-white flex items-center justify-center shadow-md shadow-purple-500/20">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[#181B2A]">
              Per-Dustbin ESP32 + HC-SR04 Wokwi Simulation Lab
            </h3>
            <p className="text-xs text-[#7D859B]">
              Every dustbin runs an ESP32 DevKit v1 + HC-SR04 Ultrasonic sensor node. Test live virtual sensors here or stream from Wokwi (<code className="font-mono">wokwi/sketch.ino</code>).
            </p>
          </div>
        </div>
        <a
          href="https://wokwi.com/projects/new/esp32"
          target="_blank"
          rel="noreferrer"
          className="px-3.5 py-2 rounded-xl bg-[#F3F4FA] hover:bg-[#E7E9F5] text-xs font-semibold text-[#181B2A] flex items-center gap-1.5"
        >
          Open Wokwi.com
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Bin Node Selector Grid */}
        <div className="lg:col-span-4 smartbin-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-sm text-[#181B2A]">
              Select Dustbin ESP32 Node ({bins.length})
            </h4>
            <span className="text-[11px] text-[#7D859B]">
              1 ESP32 / bin
            </span>
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[520px] pr-1">
            {bins.map((b) => {
              const m = STATUS_META[b.status] || STATUS_META.partially_filled;
              const isSelected = selectedBin?.id === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full text-left rounded-2xl p-3 border transition-all flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-[#F6F4FF] border-[#6C47FF]'
                      : 'bg-[#FAFBFD] border-[#ECEEF5] hover:bg-[#F3F4FA]'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-[#181B2A] flex items-center gap-1.5">
                      <span>{b.deviceId}</span>
                      {b.sensorSource === 'wokwi-live' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                          WOKWI LIVE
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#7D859B]">
                      {b.id} · {b.location}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs font-bold" style={{ color: m.color }}>
                      {b.distanceCm} cm
                    </div>
                    <div className="text-[11px] text-[#5C647B]">{b.fillPct}%</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center/Right: Interactive Virtual ESP32 + Wokwi Bridge + Serial Console */}
        <div className="lg:col-span-8 space-y-5">
          {selectedBin && (
            <div className="smartbin-card p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Interactive HC-SR04 Rig */}
              <div className="bg-[#F8F9FD] rounded-2xl border border-[#ECEEF5] p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-[#181B2A] flex items-center gap-1.5">
                    <Waves className="w-4 h-4 text-[#6C47FF]" />
                    {selectedBin.deviceId} Live Twin
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${meta.bg} ${meta.text}`}
                  >
                    {meta.label} · {selectedBin.fillPct}%
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="relative w-24 h-40 rounded-b-xl rounded-t-md border-2 border-[#CBD2E5] bg-white overflow-hidden flex flex-col justify-end shrink-0">
                    <div className="absolute top-0 inset-x-0 h-4 bg-[#181B2A] flex items-center justify-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-sky-300" />
                      <span className="w-2 h-2 rounded-full bg-sky-300" />
                    </div>
                    <div
                      className="w-full transition-all duration-300"
                      style={{
                        height: `${selectedBin.fillPct}%`,
                        backgroundColor: meta.color,
                        opacity: 0.88,
                      }}
                    />
                    <span className="absolute inset-x-0 top-6 text-center font-mono text-[10px] font-bold text-[#6C47FF]">
                      {selectedBin.distanceCm} cm
                    </span>
                  </div>

                  <div className="flex-1 space-y-2 text-xs">
                    <div>
                      <span className="text-[#7D859B]">Location: </span>
                      <span className="font-semibold">{selectedBin.location}</span>
                    </div>
                    <div>
                      <span className="text-[#7D859B]">OLED Status: </span>
                      <span className="font-mono font-semibold">
                        {selectedBin.fillPct}% FULL
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#7D859B]">LEDs:</span>
                      <span
                        className={`w-3 h-3 rounded-full ${
                          selectedBin.ledState === 'green' ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`w-3 h-3 rounded-full ${
                          selectedBin.ledState === 'yellow' ? 'bg-amber-400' : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`w-3 h-3 rounded-full ${
                          selectedBin.ledState === 'red' ? 'bg-rose-500 animate-pulse' : 'bg-slate-200'
                        }`}
                      />
                      {selectedBin.buzzerActive && (
                        <span className="text-[10px] font-bold text-rose-600">
                          BUZZER ON
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[#5C647B]">
                      <Wifi className="w-3.5 h-3.5 text-[#6C47FF]" />
                      {selectedBin.rssi} dBm · {selectedBin.tempC}°C
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>HC-SR04 Distance Slider</span>
                    <span className="font-mono text-[#6C47FF]">
                      {selectedBin.distanceCm} cm
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={selectedBin.binHeightCm || 100}
                    value={selectedBin.distanceCm}
                    disabled={sending}
                    onChange={(e) => handleSliderUpdate(e.target.value)}
                    className="w-full accent-[#6C47FF] cursor-pointer"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleSliderUpdate(5)}
                    className="flex-1 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Trigger Overflow
                  </button>
                  <button
                    onClick={() => apiPost(`/api/bins/${selectedBin.id}/empty`).then(onRefresh)}
                    className="flex-1 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Empty Bin
                  </button>
                  <button
                    onClick={() => onSelectBin(selectedBin)}
                    className="px-3 py-2 rounded-xl bg-white border border-[#DCE0EE] text-xs font-semibold cursor-pointer"
                  >
                    Full View
                  </button>
                </div>
              </div>

              {/* Wokwi Hardware Bridge & Test Packet Injector */}
              <div className="space-y-3">
                <div className="font-bold text-sm text-[#181B2A]">
                  Wokwi Telemetry Endpoint
                </div>
                <p className="text-xs text-[#5C647B]">
                  Send a real Wokwi ESP32 HTTP POST to <code className="font-mono bg-[#F3F4FA] px-1 rounded">/api/iot/telemetry</code> or run <code className="font-mono bg-[#F3F4FA] px-1 rounded">python wokwi/bridge.py --tcp 127.0.0.1:4000</code>.
                </p>

                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="text-[11px] font-semibold text-[#7D859B]">
                      Test Echo Distance (cm)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={testDistance}
                      onChange={(e) => setTestDistance(e.target.value)}
                      className="w-full mt-1 rounded-xl border border-[#DCE0EE] px-3 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <button
                    onClick={handleSendWokwiTelemetry}
                    disabled={sending}
                    className="mt-5 px-3.5 py-2 rounded-xl smartbin-gradient text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Inject Wokwi Packet
                  </button>
                </div>

                <div className="relative bg-[#181B2A] text-[#E4E7F5] rounded-xl p-3 font-mono text-[11px] overflow-x-auto">
                  <pre>{wokwiCode}</pre>
                  <button
                    onClick={() => copyText('ino', wokwiCode)}
                    className="absolute right-2 top-2 px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'ino' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>

                <div className="relative bg-[#F4F5FA] border border-[#E2E5F0] text-[#181B2A] rounded-xl p-2.5 font-mono text-[10px] overflow-x-auto">
                  <div className="pr-14 truncate">{curlCmd}</div>
                  <button
                    onClick={() => copyText('curl', curlCmd)}
                    className="absolute right-2 top-1.5 px-2 py-1 rounded bg-white border border-[#DCE0EE] text-[10px] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'curl' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    cURL
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Live Serial / Telemetry Stream */}
          <div className="smartbin-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold text-sm text-[#181B2A] flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#6C47FF]" />
                Live ESP32 Serial &amp; Telemetry Monitor
              </div>
              <span className="text-[11px] font-mono text-emerald-600 font-semibold">
                115200 baud · WebSocket synced
              </span>
            </div>
            <div className="bg-[#121523] text-[#D7DEF5] rounded-2xl p-4 font-mono text-xs space-y-1.5 max-h-60 overflow-y-auto">
              {(snapshot?.esp32Logs || []).map((log) => (
                <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-[#6E7899] shrink-0">
                    {new Date(log.ts).toLocaleTimeString()}
                  </span>
                  <span
                    className={`shrink-0 px-1.5 rounded text-[10px] font-semibold ${
                      log.source === 'wokwi-live'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-purple-500/20 text-purple-300'
                    }`}
                  >
                    {log.source}
                  </span>
                  <span className="break-all">{log.raw}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
