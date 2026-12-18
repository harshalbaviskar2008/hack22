/*
 * SmartBin IoT Node - ESP32 + HC-SR04 Ultrasonic Sensor (Wokwi Ready)
 * -------------------------------------------------------------------
 * Change BIN_ID to match any bin in your SmartBin dashboard (e.g. "B-104", "B-067", "B-031").
 * If running in Wokwi.com, set SERVER_URL to your public tunnel (e.g., ngrok)
 * or run `python wokwi/bridge.py` locally when using Wokwi VS Code / CLI RFC2217 serial.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// --- Node Configuration ---
const char* BIN_ID       = "B-104";
const float BIN_HEIGHT_CM = 100.0;
const char* WIFI_SSID    = "Wokwi-GUEST";
const char* WIFI_PASS    = "";

// Point to your SmartBin backend (use ngrok URL when simulating on wokwi.com)
const char* SERVER_URL   = "http://host.wokwi.internal:3001/api/iot/telemetry";

// --- Pin Definitions ---
const int TRIG_PIN   = 5;
const int ECHO_PIN   = 18;
const int LED_GREEN  = 12;
const int LED_YELLOW = 13;
const int LED_RED    = 14;
const int BUZZER_PIN = 27;

// --- OLED Display ---
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
bool oledReady = false;

unsigned long lastSendMs = 0;
const unsigned long SEND_INTERVAL_MS = 2500;

float readUltrasonicDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  if (duration == 0) return BIN_HEIGHT_CM;
  float dist = (duration * 0.0343f) / 2.0f;
  if (dist < 0.0f) dist = 0.0f;
  if (dist > BIN_HEIGHT_CM) dist = BIN_HEIGHT_CM;
  return dist;
}

const char* classifyStatus(float fillPct) {
  if (fillPct >= 90.0f) return "OVERFLOWING";
  if (fillPct >= 70.0f) return "ALMOST FULL";
  if (fillPct >= 20.0f) return "PARTIAL";
  return "EMPTY";
}

void updateIndicators(float fillPct) {
  digitalWrite(LED_GREEN,  fillPct < 70.0f ? HIGH : LOW);
  digitalWrite(LED_YELLOW, (fillPct >= 70.0f && fillPct < 90.0f) ? HIGH : LOW);
  digitalWrite(LED_RED,    fillPct >= 90.0f ? HIGH : LOW);

  if (fillPct >= 90.0f) {
    tone(BUZZER_PIN, 1800, 180);
  } else {
    noTone(BUZZER_PIN);
  }
}

void renderOled(float distanceCm, float fillPct, const char* status) {
  if (!oledReady) return;
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.print("SMARTBIN ");
  display.println(BIN_ID);
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  display.setTextSize(2);
  display.setCursor(0, 16);
  display.print(fillPct, 0);
  display.println("% FULL");

  display.setTextSize(1);
  display.setCursor(0, 38);
  display.print("Echo: ");
  display.print(distanceCm, 1);
  display.println(" cm");

  display.setCursor(0, 50);
  display.print("State: ");
  display.println(status);
  display.display();
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_YELLOW, OUTPUT);
  pinMode(LED_RED, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  if (display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    oledReady = true;
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 20);
    display.println("SmartBin Booting...");
    display.display();
  }

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting WiFi");
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 20) {
    delay(300);
    Serial.print(".");
    tries++;
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi connected, IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi offline - emitting Serial JSON telemetry");
  }
}

void loop() {
  unsigned long now = millis();
  if (now - lastSendMs < SEND_INTERVAL_MS) {
    delay(50);
    return;
  }
  lastSendMs = now;

  float distanceCm = readUltrasonicDistanceCm();
  float fillPct = ((BIN_HEIGHT_CM - distanceCm) / BIN_HEIGHT_CM) * 100.0f;
  if (fillPct < 0.0f) fillPct = 0.0f;
  if (fillPct > 100.0f) fillPct = 100.0f;

  const char* status = classifyStatus(fillPct);
  updateIndicators(fillPct);
  renderOled(distanceCm, fillPct, status);

  int rssi = WiFi.status() == WL_CONNECTED ? WiFi.RSSI() : -62;
  float tempC = 25.5f + (fillPct * 0.04f);

  // Emit structured JSON over Serial (works with wokwi/bridge.py or Web Serial)
  String json = "{";
  json += "\"binId\":\"" + String(BIN_ID) + "\",";
  json += "\"distanceCm\":" + String(distanceCm, 1) + ",";
  json += "\"fillPct\":" + String(fillPct, 1) + ",";
  json += "\"binHeightCm\":" + String(BIN_HEIGHT_CM, 0) + ",";
  json += "\"rssi\":" + String(rssi) + ",";
  json += "\"tempC\":" + String(tempC, 1) + ",";
  json += "\"source\":\"wokwi-live\"";
  json += "}";

  Serial.println(json);

  // Also POST directly over WiFi if reachable
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(SERVER_URL);
    http.addHeader("Content-Type", "application/json");
    http.setTimeout(2500);
    int code = http.POST(json);
    if (code > 0) {
      Serial.printf("[HTTP] Telemetry synced -> %d\n", code);
    }
    http.end();
  }
}
