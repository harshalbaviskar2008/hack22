import {
  getBinStatus,
  getStatusLabel,
  predictBinOverflow,
  computePriorityScore,
} from './analytics.mjs';
import { optimizeCollectionRoute } from './optimizer.mjs';

export const DEPOT = {
  id: 'DEPOT-01',
  name: 'Central Municipal Depot',
  x: 41,
  y: 44,
  lat: 28.6139,
  lng: 77.209,
};

const SEED_BINS = [
  // Top Priority / Overflowing & Nearly Full (matching visual layout)
  { id: 'B-104', location: 'Market Area', zone: 'Market Area', wasteType: 'Mixed Municipal', x: 64, y: 39, fillPct: 95, rate: 6.4 },
  { id: 'B-067', location: 'Riverside St.', zone: 'Riverside St.', wasteType: 'Organic & Plastic', x: 24, y: 74, fillPct: 92, rate: 5.8 },
  { id: 'B-112', location: 'Bus Depot', zone: 'Bus Depot', wasteType: 'General Waste', x: 78, y: 63, fillPct: 91, rate: 5.5 },
  { id: 'B-031', location: 'Station Road', zone: 'Station Road', wasteType: 'Mixed Municipal', x: 37, y: 24, fillPct: 89, rate: 4.9 },
  { id: 'B-089', location: 'Central Park', zone: 'Central Park', wasteType: 'Recyclable', x: 67, y: 18, fillPct: 87, rate: 4.5 },
  { id: 'B-076', location: 'School Lane', zone: 'School Lane', wasteType: 'Paper & Organic', x: 18, y: 31, fillPct: 84, rate: 4.2 },
  { id: 'B-052', location: 'Lake View', zone: 'Lake View', wasteType: 'General Waste', x: 86, y: 47, fillPct: 81, rate: 3.9 },
  { id: 'B-018', location: 'Temple Square', zone: 'Temple Square', wasteType: 'Organic', x: 56, y: 67, fillPct: 78, rate: 4.1 },

  // Additional Nearly Full
  { id: 'B-109', location: 'Market North Gate', zone: 'Market Area', wasteType: 'Organic', x: 58, y: 32, fillPct: 75, rate: 5.1 },
  { id: 'B-044', location: 'Station Plaza', zone: 'Station Road', wasteType: 'Recyclable', x: 43, y: 19, fillPct: 72, rate: 3.7 },

  // Partially Filled (20% - 69%)
  { id: 'B-021', location: 'Central Park East', zone: 'Central Park', wasteType: 'Organic', x: 75, y: 24, fillPct: 64, rate: 3.4 },
  { id: 'B-035', location: 'Riverside Walk', zone: 'Riverside St.', wasteType: 'General Waste', x: 17, y: 62, fillPct: 61, rate: 3.2 },
  { id: 'B-083', location: 'School Playground', zone: 'School Lane', wasteType: 'Recyclable', x: 14, y: 43, fillPct: 58, rate: 2.9 },
  { id: 'B-094', location: 'Bus Terminal B', zone: 'Bus Depot', wasteType: 'General Waste', x: 82, y: 74, fillPct: 55, rate: 4.0 },
  { id: 'B-012', location: 'Temple East Arch', zone: 'Temple Square', wasteType: 'Organic', x: 64, y: 75, fillPct: 51, rate: 3.1 },
  { id: 'B-061', location: 'Lake Promenade', zone: 'Lake View', wasteType: 'Recyclable', x: 89, y: 31, fillPct: 48, rate: 2.6 },
  { id: 'B-118', location: 'Market Arcade', zone: 'Market Area', wasteType: 'Plastic & Paper', x: 51, y: 43, fillPct: 45, rate: 4.4 },
  { id: 'B-029', location: 'Station Cross', zone: 'Station Road', wasteType: 'General Waste', x: 31, y: 15, fillPct: 42, rate: 2.8 },
  { id: 'B-057', location: 'Park Fountain', zone: 'Central Park', wasteType: 'Mixed Municipal', x: 54, y: 14, fillPct: 38, rate: 2.5 },
  { id: 'B-072', location: 'River Bridge', zone: 'Riverside St.', wasteType: 'General Waste', x: 31, y: 83, fillPct: 35, rate: 2.7 },
  { id: 'B-099', location: 'School Library', zone: 'School Lane', wasteType: 'Paper', x: 24, y: 49, fillPct: 31, rate: 2.1 },
  { id: 'B-048', location: 'Lake Pier', zone: 'Lake View', wasteType: 'Recyclable', x: 85, y: 18, fillPct: 27, rate: 2.3 },
  { id: 'B-015', location: 'Temple Garden', zone: 'Temple Square', wasteType: 'Organic', x: 47, y: 79, fillPct: 24, rate: 2.4 },

  // Empty (0% - 19%)
  { id: 'B-005', location: 'Depot South Gate', zone: 'Bus Depot', wasteType: 'General Waste', x: 71, y: 54, fillPct: 16, rate: 3.0 },
  { id: 'B-019', location: 'Central Lawn', zone: 'Central Park', wasteType: 'Organic', x: 63, y: 27, fillPct: 14, rate: 2.2 },
  { id: 'B-042', location: 'Market Alley', zone: 'Market Area', wasteType: 'Recyclable', x: 48, y: 54, fillPct: 12, rate: 3.8 },
  { id: 'B-063', location: 'River South Bank', zone: 'Riverside St.', wasteType: 'General Waste', x: 14, y: 80, fillPct: 9, rate: 2.0 },
  { id: 'B-088', location: 'Station West', zone: 'Station Road', wasteType: 'Plastic', x: 27, y: 29, fillPct: 7, rate: 2.5 },
  { id: 'B-101', location: 'School Annex', zone: 'School Lane', wasteType: 'Paper', x: 12, y: 19, fillPct: 5, rate: 1.9 },
  { id: 'B-115', location: 'Temple North', zone: 'Temple Square', wasteType: 'Organic', x: 42, y: 63, fillPct: 4, rate: 2.3 },
  { id: 'B-120', location: 'Lake Boathouse', zone: 'Lake View', wasteType: 'Recyclable', x: 91, y: 59, fillPct: 8, rate: 1.8 },
  { id: 'B-124', location: 'Bus Bay 4', zone: 'Bus Depot', wasteType: 'Mixed Municipal', x: 74, y: 84, fillPct: 11, rate: 3.3 },
];

function coordsToLatLng(x, y) {
  // Maps normalized [0..100] grid onto ~4.5 km x 4.5 km city district centered around DEPOT
  const lat = DEPOT.lat + ((50 - y) / 100) * 0.042;
  const lng = DEPOT.lng + ((x - 50) / 100) * 0.048;
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

function buildSeedHistory(fillPct, rate, binHeightCm, nowMs) {
  const history = [];
  const points = 16; // every 1.5h over 24h
  let cursor = fillPct;
  const arr = [];
  for (let i = 0; i < points; i++) {
    const ts = nowMs - i * 90 * 60 * 1000;
    const clamped = Math.max(4, Math.min(100, Number(cursor.toFixed(1))));
    arr.unshift({
      ts,
      fillPct: clamped,
      distanceCm: Number((((100 - clamped) / 100) * binHeightCm).toFixed(1)),
    });
    const stepDrop = rate * 1.5 * (0.85 + Math.random() * 0.3);
    cursor -= stepDrop;
    if (cursor < 5 && i < points - 3) {
      // Simulate an earlier collection event
      cursor = 88;
    }
  }
  history.push(...arr);
  return history;
}

export class SmartWasteEngine {
  constructor() {
    this.listeners = new Set();
    this.settings = {
      simulationRunning: true,
      simulationSpeed: 1, // 1x, 2x, 5x
      nearlyFullThreshold: 70,
      overflowThreshold: 90,
      autoAlerts: true,
      routeMaxStops: 8,
    };

    const nowMs = Date.now();
    this.bins = SEED_BINS.map((seed, idx) => {
      const { lat, lng } = coordsToLatLng(seed.x, seed.y);
      const binHeightCm = 100;
      const distanceCm = Number(
        (((100 - seed.fillPct) / 100) * binHeightCm).toFixed(1)
      );
      const bin = {
        id: seed.id,
        deviceId: `ESP32-${seed.id}`,
        location: seed.location,
        zone: seed.zone,
        wasteType: seed.wasteType,
        x: seed.x,
        y: seed.y,
        lat,
        lng,
        capacityKg: 120,
        binHeightCm,
        fillPct: seed.fillPct,
        distanceCm,
        baseFillRatePerHour: seed.rate,
        batteryPct: Math.round(72 + ((idx * 7) % 27)),
        rssi: -52 - ((idx * 3) % 24),
        tempC: Number((24.2 + ((idx * 1.3) % 8.5)).toFixed(1)),
        sensorSource: 'virtual-esp32',
        wokwiLastSeen: null,
        lastUpdated: new Date(nowMs - ((idx * 45) % 180) * 1000).toISOString(),
        lastCollectedAt: new Date(
          nowMs - (6 + (idx % 18)) * 3600 * 1000
        ).toISOString(),
        history: buildSeedHistory(seed.fillPct, seed.rate, binHeightCm, nowMs),
      };
      return this.#enrichBin(bin, nowMs);
    });

    this.alerts = this.#seedInitialAlerts(nowMs);
    this.collectionHistory = this.#seedCollectionHistory(nowMs);
    this.esp32Logs = this.#seedEsp32Logs(nowMs);

    this.trucks = [
      {
        id: 'T-07',
        name: 'Truck T-07',
        driver: 'A. Sharma',
        capacityKg: 1500,
        status: 'ready', // ready | en_route | returning
        nextRun: '4:30 PM',
        x: DEPOT.x,
        y: DEPOT.y,
        activeStopIndex: -1,
        activeStops: [],
        collectedInRun: 0,
      },
      {
        id: 'T-04',
        name: 'Truck T-04',
        driver: 'M. Verma',
        capacityKg: 1200,
        status: 'ready',
        nextRun: '6:00 PM',
        x: DEPOT.x - 2,
        y: DEPOT.y + 2,
        activeStopIndex: -1,
        activeStops: [],
        collectedInRun: 0,
      },
    ];

    this.activeRouteRunTimer = null;
    this.simTimer = setInterval(() => {
      if (this.settings.simulationRunning) {
        this.tickSimulation();
      }
    }, 3000);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  #broadcast(eventType = 'state_update', extra = {}) {
    const payload = {
      type: eventType,
      timestamp: new Date().toISOString(),
      ...extra,
    };
    for (const fn of this.listeners) {
      try {
        fn(payload);
      } catch {
        // ignore closed listener
      }
    }
  }

  #enrichBin(bin, nowMs = Date.now()) {
    const status = getBinStatus(bin.fillPct);
    const statusLabel = getStatusLabel(status);
    const prediction = predictBinOverflow(bin, nowMs);
    const enriched = {
      ...bin,
      status,
      statusLabel,
      prediction,
      ledState:
        status === 'overflowing'
          ? 'red'
          : status === 'nearly_full'
          ? 'yellow'
          : 'green',
      buzzerActive: status === 'overflowing',
    };
    enriched.priorityScore = computePriorityScore(enriched, prediction);
    return enriched;
  }

  #seedInitialAlerts(nowMs) {
    const criticalBins = this.bins
      .filter((b) => b.fillPct >= 80)
      .sort((a, b) => b.fillPct - a.fillPct);
    return criticalBins.map((b, idx) => ({
      id: `ALT-${1000 + idx}`,
      binId: b.id,
      location: b.location,
      zone: b.zone,
      fillPct: b.fillPct,
      status: b.status,
      statusLabel: b.statusLabel,
      severity: b.fillPct >= 90 ? 'critical' : 'warning',
      message:
        b.fillPct >= 90
          ? `Overflowing at ${b.fillPct}% capacity — immediate dispatch required`
          : `Approaching capacity (${b.fillPct}%) — predicted overflow in ${b.prediction.hoursToOverflow}h`,
      createdAt: new Date(nowMs - idx * 5 * 60 * 1000).toISOString(),
      acknowledged: false,
      resolved: false,
    }));
  }

  #seedCollectionHistory(nowMs) {
    const records = [
      { truckId: 'T-07', zone: 'Market Area', binsCollected: 7, loadKg: 685, distanceKm: 8.4, savedKm: 3.1, durationMin: 42, hoursAgo: 5 },
      { truckId: 'T-04', zone: 'Station Road', binsCollected: 6, loadKg: 540, distanceKm: 7.2, savedKm: 2.6, durationMin: 36, hoursAgo: 11 },
      { truckId: 'T-07', zone: 'Central Park', binsCollected: 5, loadKg: 460, distanceKm: 6.5, savedKm: 2.2, durationMin: 31, hoursAgo: 22 },
      { truckId: 'T-04', zone: 'Riverside St.', binsCollected: 8, loadKg: 745, distanceKm: 9.8, savedKm: 3.8, durationMin: 48, hoursAgo: 29 },
      { truckId: 'T-07', zone: 'School Lane', binsCollected: 6, loadKg: 510, distanceKm: 7.1, savedKm: 2.4, durationMin: 35, hoursAgo: 46 },
      { truckId: 'T-07', zone: 'Bus Depot', binsCollected: 9, loadKg: 820, distanceKm: 10.6, savedKm: 4.1, durationMin: 53, hoursAgo: 54 },
      { truckId: 'T-04', zone: 'Lake View', binsCollected: 5, loadKg: 430, distanceKm: 6.1, savedKm: 1.9, durationMin: 29, hoursAgo: 71 },
      { truckId: 'T-07', zone: 'Temple Square', binsCollected: 6, loadKg: 590, distanceKm: 7.5, savedKm: 2.8, durationMin: 38, hoursAgo: 94 },
    ];
    return records.map((r, idx) => ({
      id: `COL-${202600 + idx}`,
      truckId: r.truckId,
      zone: r.zone,
      binsCollected: r.binsCollected,
      binIds: this.bins
        .filter((b) => b.zone === r.zone)
        .slice(0, r.binsCollected)
        .map((b) => b.id),
      loadKg: r.loadKg,
      distanceKm: r.distanceKm,
      distanceSavedKm: r.savedKm,
      fuelSavedL: Number((r.savedKm * 0.38).toFixed(2)),
      co2SavedKg: Number((r.savedKm * 0.38 * 2.68).toFixed(2)),
      durationMin: r.durationMin,
      completedAt: new Date(nowMs - r.hoursAgo * 3600 * 1000).toISOString(),
    }));
  }

  #seedEsp32Logs(nowMs) {
    return this.bins.slice(0, 6).map((b, i) => ({
      id: `LOG-${nowMs}-${i}`,
      binId: b.id,
      deviceId: b.deviceId,
      source: b.sensorSource,
      distanceCm: b.distanceCm,
      fillPct: b.fillPct,
      status: b.statusLabel,
      rssi: b.rssi,
      raw: `[${b.deviceId}] HC-SR04 echo=${b.distanceCm}cm | fill=${b.fillPct}% | LED=${b.ledState.toUpperCase()} | RSSI=${b.rssi}dBm`,
      ts: new Date(nowMs - i * 4000).toISOString(),
    }));
  }

  #maybeEmitAlert(bin) {
    if (!this.settings.autoAlerts) return;
    if (bin.fillPct < this.settings.nearlyFullThreshold) return;

    const existingActive = this.alerts.find(
      (a) => !a.resolved && a.binId === bin.id
    );
    const severity =
      bin.fillPct >= this.settings.overflowThreshold ? 'critical' : 'warning';

    if (existingActive) {
      // Upgrade warning -> critical if bin crossed overflow threshold
      if (existingActive.severity !== severity) {
        existingActive.severity = severity;
        existingActive.fillPct = bin.fillPct;
        existingActive.status = bin.status;
        existingActive.statusLabel = bin.statusLabel;
        existingActive.message =
          severity === 'critical'
            ? `Overflowing at ${bin.fillPct}% capacity — immediate dispatch required`
            : `Approaching capacity (${bin.fillPct}%) — predicted overflow in ${bin.prediction.hoursToOverflow}h`;
        existingActive.createdAt = new Date().toISOString();
      } else {
        existingActive.fillPct = bin.fillPct;
      }
      return;
    }

    this.alerts.unshift({
      id: `ALT-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      binId: bin.id,
      location: bin.location,
      zone: bin.zone,
      fillPct: bin.fillPct,
      status: bin.status,
      statusLabel: bin.statusLabel,
      severity,
      message:
        severity === 'critical'
          ? `Overflowing at ${bin.fillPct}% capacity — immediate dispatch required`
          : `Approaching capacity (${bin.fillPct}%) — predicted overflow in ${bin.prediction.hoursToOverflow}h`,
      createdAt: new Date().toISOString(),
      acknowledged: false,
      resolved: false,
    });

    if (this.alerts.length > 80) {
      this.alerts = this.alerts.slice(0, 80);
    }
  }

  tickSimulation() {
    const nowMs = Date.now();
    // Simulate ~8 minutes of waste accumulation per 3s tick * speed
    const simHours = (8 / 60) * this.settings.simulationSpeed;

    this.bins = this.bins.map((bin) => {
      // If a real Wokwi ESP32 sent telemetry in the last 20 seconds, don't overwrite it with simulated drift
      if (
        bin.sensorSource === 'wokwi-live' &&
        bin.wokwiLastSeen &&
        nowMs - new Date(bin.wokwiLastSeen).getTime() < 20000
      ) {
        return bin;
      }

      if (bin.sensorSource === 'wokwi-live' && bin.wokwiLastSeen) {
        // Fallback back to virtual after 20s inactivity if desired, or keep last reading?
        // Revert source label if stale > 45s so UI accurately reflects live link
        if (nowMs - new Date(bin.wokwiLastSeen).getTime() > 45000) {
          bin.sensorSource = 'virtual-esp32';
        }
      }

      const noise = 0.5 + Math.random() * 1.1;
      const delta = bin.baseFillRatePerHour * simHours * noise;
      const nextFill = Math.min(100, Number((bin.fillPct + delta).toFixed(1)));
      const nextDist = Number(
        (((100 - nextFill) / 100) * bin.binHeightCm).toFixed(1)
      );

      const history = [...bin.history];
      const lastHist = history[history.length - 1];
      if (!lastHist || nowMs - lastHist.ts >= 15000) {
        history.push({ ts: nowMs, fillPct: nextFill, distanceCm: nextDist });
        if (history.length > 48) history.shift();
      }

      const updated = this.#enrichBin(
        {
          ...bin,
          fillPct: nextFill,
          distanceCm: nextDist,
          rssi: Math.max(-85, Math.min(-42, bin.rssi + Math.round((Math.random() - 0.5) * 2))),
          tempC: Number((bin.tempC + (Math.random() - 0.48) * 0.1).toFixed(1)),
          lastUpdated: new Date(nowMs).toISOString(),
          history,
        },
        nowMs
      );
      this.#maybeEmitAlert(updated);
      return updated;
    });

    this.#broadcast('tick');
  }

  ingestEsp32Telemetry({
    binId,
    distanceCm,
    fillPct,
    binHeightCm,
    rssi,
    batteryPct,
    tempC,
    source = 'wokwi-live',
    rawSerial = null,
  }) {
    const idx = this.bins.findIndex(
      (b) => b.id.toLowerCase() === String(binId).toLowerCase()
    );
    if (idx === -1) {
      throw new Error(`Bin ${binId} not found`);
    }

    const nowMs = Date.now();
    const current = this.bins[idx];
    const height = Number(binHeightCm) || current.binHeightCm || 100;

    let computedFill = fillPct;
    let computedDist = distanceCm;

    if (typeof distanceCm === 'number' && !Number.isNaN(distanceCm)) {
      computedDist = Math.max(0, Math.min(height, Number(distanceCm.toFixed(1))));
      computedFill = Number(
        Math.max(0, Math.min(100, ((height - computedDist) / height) * 100)).toFixed(1)
      );
    } else if (typeof fillPct === 'number' && !Number.isNaN(fillPct)) {
      computedFill = Math.max(0, Math.min(100, Number(fillPct.toFixed(1))));
      computedDist = Number((((100 - computedFill) / 100) * height).toFixed(1));
    } else {
      throw new Error('Either distanceCm or fillPct is required');
    }

    const history = [
      ...current.history,
      { ts: nowMs, fillPct: computedFill, distanceCm: computedDist },
    ].slice(-48);

    const updated = this.#enrichBin(
      {
        ...current,
        binHeightCm: height,
        fillPct: computedFill,
        distanceCm: computedDist,
        rssi: typeof rssi === 'number' ? rssi : current.rssi,
        batteryPct:
          typeof batteryPct === 'number' ? batteryPct : current.batteryPct,
        tempC: typeof tempC === 'number' ? tempC : current.tempC,
        sensorSource: source,
        wokwiLastSeen:
          source === 'wokwi-live'
            ? new Date(nowMs).toISOString()
            : current.wokwiLastSeen,
        lastUpdated: new Date(nowMs).toISOString(),
        history,
      },
      nowMs
    );

    this.bins[idx] = updated;

    // Resolve alerts if bin became < 70%, otherwise emit/update alert
    if (updated.fillPct < this.settings.nearlyFullThreshold) {
      this.alerts.forEach((a) => {
        if (a.binId === updated.id && !a.resolved) a.resolved = true;
      });
    } else {
      this.#maybeEmitAlert(updated);
    }

    const logEntry = {
      id: `LOG-${nowMs}-${Math.floor(Math.random() * 999)}`,
      binId: updated.id,
      deviceId: updated.deviceId,
      source,
      distanceCm: updated.distanceCm,
      fillPct: updated.fillPct,
      status: updated.statusLabel,
      rssi: updated.rssi,
      raw:
        rawSerial ||
        `[${updated.deviceId}] HC-SR04 echo=${updated.distanceCm}cm | fill=${updated.fillPct}% | LED=${updated.ledState.toUpperCase()} | src=${source}`,
      ts: new Date(nowMs).toISOString(),
    };
    this.esp32Logs.unshift(logEntry);
    if (this.esp32Logs.length > 60) this.esp32Logs = this.esp32Logs.slice(0, 60);

    this.#broadcast('telemetry', { binId: updated.id, log: logEntry });
    return { bin: updated, log: logEntry };
  }

  emptyBin(binId) {
    const idx = this.bins.findIndex((b) => b.id === binId);
    if (idx === -1) throw new Error(`Bin ${binId} not found`);
    const nowMs = Date.now();
    const current = this.bins[idx];
    const fillPct = 4;
    const distanceCm = Number((((100 - fillPct) / 100) * current.binHeightCm).toFixed(1));
    const history = [...current.history, { ts: nowMs, fillPct, distanceCm }].slice(-48);

    const updated = this.#enrichBin(
      {
        ...current,
        fillPct,
        distanceCm,
        lastCollectedAt: new Date(nowMs).toISOString(),
        lastUpdated: new Date(nowMs).toISOString(),
        history,
      },
      nowMs
    );
    this.bins[idx] = updated;

    this.alerts.forEach((a) => {
      if (a.binId === binId && !a.resolved) a.resolved = true;
    });

    this.#broadcast('bin_collected', { binId });
    return updated;
  }

  addBin({ id, location, zone, wasteType, x, y, fillPct = 15, baseFillRatePerHour = 3.5 }) {
    const cleanId =
      id || `B-${Math.floor(130 + Math.random() * 800)}`;
    if (this.bins.some((b) => b.id === cleanId)) {
      throw new Error(`Bin ID ${cleanId} already exists`);
    }
    const nowMs = Date.now();
    const nx = typeof x === 'number' ? x : Math.round(15 + Math.random() * 75);
    const ny = typeof y === 'number' ? y : Math.round(15 + Math.random() * 75);
    const { lat, lng } = coordsToLatLng(nx, ny);
    const binHeightCm = 100;
    const distanceCm = Number((((100 - fillPct) / 100) * binHeightCm).toFixed(1));

    const newBin = this.#enrichBin(
      {
        id: cleanId,
        deviceId: `ESP32-${cleanId}`,
        location: location || `${zone || 'Market Area'} Node`,
        zone: zone || 'Market Area',
        wasteType: wasteType || 'Mixed Municipal',
        x: nx,
        y: ny,
        lat,
        lng,
        capacityKg: 120,
        binHeightCm,
        fillPct,
        distanceCm,
        baseFillRatePerHour,
        batteryPct: 100,
        rssi: -49,
        tempC: 25.0,
        sensorSource: 'virtual-esp32',
        wokwiLastSeen: null,
        lastUpdated: new Date(nowMs).toISOString(),
        lastCollectedAt: new Date(nowMs).toISOString(),
        history: [{ ts: nowMs, fillPct, distanceCm }],
      },
      nowMs
    );

    this.bins.push(newBin);
    this.#maybeEmitAlert(newBin);
    this.#broadcast('bin_added', { binId: newBin.id });
    return newBin;
  }

  getOptimizedRoute(options = {}) {
    return optimizeCollectionRoute(this.bins, DEPOT, {
      maxStops: this.settings.routeMaxStops,
      ...options,
    });
  }

  dispatchCollectionRun({ truckId = 'T-07', zone = 'All Zones', minFillPct = 70, binIds = null } = {}) {
    const truck = this.trucks.find((t) => t.id === truckId) || this.trucks[0];
    if (truck.status === 'en_route') {
      return { message: 'Truck is already en route', truck, route: null };
    }

    const route = this.getOptimizedRoute({ zone, minFillPct, binIds });
    if (route.stops.length === 0) {
      return { message: 'No bins require collection for this criteria', truck, route };
    }

    truck.status = 'en_route';
    truck.activeStops = route.stops;
    truck.activeStopIndex = 0;
    truck.collectedInRun = 0;
    const totalLoadBefore = route.estimatedLoadKg;

    if (this.activeRouteRunTimer) clearInterval(this.activeRouteRunTimer);

    this.#broadcast('dispatch_started', { truckId: truck.id, route });

    let step = 0;
    this.activeRouteRunTimer = setInterval(() => {
      if (step < route.stops.length) {
        const stop = route.stops[step];
        truck.x = stop.x;
        truck.y = stop.y;
        truck.activeStopIndex = step;
        this.emptyBin(stop.binId);
        truck.collectedInRun += 1;
        step += 1;
        this.#broadcast('truck_progress', { truckId: truck.id, step, total: route.stops.length });
      } else {
        // Return to depot and log record
        clearInterval(this.activeRouteRunTimer);
        this.activeRouteRunTimer = null;
        truck.status = 'ready';
        truck.x = DEPOT.x;
        truck.y = DEPOT.y;
        truck.activeStopIndex = -1;

        const record = {
          id: `COL-${Date.now().toString().slice(-6)}`,
          truckId: truck.id,
          zone: zone === 'All Zones' ? 'Multi-Zone Priority' : zone,
          binsCollected: route.stops.length,
          binIds: route.stops.map((s) => s.binId),
          loadKg: totalLoadBefore,
          distanceKm: route.optimizedDistanceKm,
          distanceSavedKm: route.distanceSavedKm,
          fuelSavedL: route.fuelSavedL,
          co2SavedKg: route.co2SavedKg,
          durationMin: route.estimatedMinutes,
          completedAt: new Date().toISOString(),
        };
        this.collectionHistory.unshift(record);
        truck.activeStops = [];
        this.#broadcast('dispatch_completed', { truckId: truck.id, record });
      }
    }, 1100);

    return { message: 'Dispatch started', truck, route };
  }

  acknowledgeAlert(alertId) {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      this.#broadcast('alert_updated');
    }
    return alert;
  }

  resolveAlert(alertId) {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      this.#broadcast('alert_updated');
    }
    return alert;
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    this.#broadcast('settings_updated');
    return this.settings;
  }

  getAnalyticsSummary() {
    const total = this.bins.length;
    const counts = {
      empty: 0,
      partially_filled: 0,
      nearly_full: 0,
      overflowing: 0,
    };
    const zoneMap = {};

    for (const b of this.bins) {
      counts[b.status] += 1;
      if (!zoneMap[b.zone]) {
        zoneMap[b.zone] = {
          zone: b.zone,
          total: 0,
          avgFill: 0,
          overflowing: 0,
          nearlyFull: 0,
          avgRate: 0,
        };
      }
      const z = zoneMap[b.zone];
      z.total += 1;
      z.avgFill += b.fillPct;
      z.avgRate += b.prediction.ratePerHour;
      if (b.status === 'overflowing') z.overflowing += 1;
      if (b.status === 'nearly_full') z.nearlyFull += 1;
    }

    const zones = Object.values(zoneMap).map((z) => ({
      ...z,
      avgFill: Math.round(z.avgFill / z.total),
      avgRate: Number((z.avgRate / z.total).toFixed(2)),
    }));

    // 24h city-wide waste generation trend (synthetic aggregated from bins + diurnal curve)
    const hourlyTrend = [];
    for (let h = 0; h < 24; h += 2) {
      const label = `${String(h).padStart(2, '0')}:00`;
      const diurnal =
        h >= 8 && h <= 13
          ? 1.35
          : h >= 17 && h <= 21
          ? 1.45
          : h >= 0 && h <= 5
          ? 0.45
          : 0.9;
      const avgFillAtHour = Math.round(
        Math.min(
          92,
          Math.max(
            24,
            34 + diurnal * 24 + Math.sin((h / 24) * Math.PI * 2) * 8
          )
        )
      );
      const collectedKg = h === 8 || h === 16 ? Math.round(420 + diurnal * 180) : Math.round(60 + diurnal * 90);
      hourlyTrend.push({
        hour: label,
        avgFillPct: avgFillAtHour,
        generationRateKgHr: Math.round(45 * diurnal),
        collectedKg,
      });
    }

    const totalSavedKm = Number(
      this.collectionHistory
        .reduce((s, r) => s + r.distanceSavedKm, 0)
        .toFixed(1)
    );
    const totalCo2SavedKg = Number(
      this.collectionHistory
        .reduce((s, r) => s + r.co2SavedKg, 0)
        .toFixed(1)
    );
    const totalCollectedKg = this.collectionHistory.reduce(
      (s, r) => s + r.loadKg,
      0
    );

    const normalCount = counts.empty + counts.partially_filled;

    return {
      totalBins: total,
      normalCount,
      counts,
      avgFillPct: Math.round(
        this.bins.reduce((s, b) => s + b.fillPct, 0) / Math.max(1, total)
      ),
      activeAlertsCount: this.alerts.filter((a) => !a.resolved).length,
      wokwiLiveCount: this.bins.filter((b) => b.sensorSource === 'wokwi-live').length,
      zones,
      hourlyTrend,
      totals: {
        totalSavedKm,
        totalCo2SavedKg,
        totalCollectedKg,
        totalRuns: this.collectionHistory.length,
      },
    };
  }

  getSnapshot(zone = 'All Zones') {
    const filteredBins =
      zone && zone !== 'All Zones'
        ? this.bins.filter((b) => b.zone === zone)
        : this.bins;

    const priorityBins = [...filteredBins]
      .sort((a, b) => b.priorityScore - a.priorityScore || b.fillPct - a.fillPct);

    const activeAlerts = this.alerts.filter((a) => !a.resolved);
    const route = this.getOptimizedRoute({ zone });

    return {
      timestamp: new Date().toISOString(),
      depot: DEPOT,
      zones: [...new Set(this.bins.map((b) => b.zone))],
      bins: filteredBins,
      allBinsCount: this.bins.length,
      priorityBins,
      alerts: this.alerts,
      activeAlerts,
      route,
      trucks: this.trucks,
      collectionHistory: this.collectionHistory,
      esp32Logs: this.esp32Logs,
      analytics: this.getAnalyticsSummary(),
      settings: this.settings,
    };
  }
}
