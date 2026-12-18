# SmartBin ESP32 + HC-SR04 Wokwi Simulation

This folder contains the real **ESP32 + HC-SR04 Ultrasonic Sensor** circuit and Arduino firmware so each garbage bin can be simulated live in **Wokwi** and streamed directly into the SmartBin dashboard.

## Hardware Circuit (`diagram.json`)
- **ESP32 DevKit v1** (`board-esp32-devkit-v1`)
- **HC-SR04 Ultrasonic Sensor** (`TRIG -> GPIO 5`, `ECHO -> GPIO 18`)
- **SSD1306 128x64 OLED** (`SDA -> GPIO 21`, `SCL -> GPIO 22`) showing live fill %, distance in cm, and bin status
- **Status LEDs**:
  - Green (`GPIO 12`): Empty / Partially Filled (`< 70%`)
  - Yellow (`GPIO 13`): Nearly Full (`70% – 89%`)
  - Red (`GPIO 14`) + Buzzer (`GPIO 27`): Overflowing (`>= 90%`)

## Running with SmartBin Dashboard

### Option A — Wokwi VS Code Extension or `wokwi-cli` (Local)
1. Start the SmartBin app (`npm run dev`).
2. Run the Wokwi simulation in VS Code (`Wokwi: Start Simulator`) or via `wokwi-cli`.
3. In `sketch.ino`, `SERVER_URL` uses `http://host.wokwi.internal:3001/api/iot/telemetry` (or run `python wokwi/bridge.py --tcp 127.0.0.1:4000` to bridge serial JSON).
4. Click the HC-SR04 sensor inside Wokwi and drag its distance slider (`2 cm` to `100 cm`) — watch the dashboard bin, map pin, alerts, and predictions update instantaneously!

### Option B — Wokwi.com in Browser
1. Open [wokwi.com](https://wokwi.com), create a new **ESP32** project, and paste `sketch.ino`, `diagram.json`, and `libraries.txt`.
2. To connect Wokwi.com to your local backend, expose port `3001` via `ngrok http 3001` (or `cloudflared tunnel --url http://localhost:3001`) and update `SERVER_URL` in `sketch.ino`.
3. You can also test/simulate ESP32 nodes directly inside the SmartBin web app's **ESP32 Sensor Lab** modal on any bin!
