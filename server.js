require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mqtt = require('mqtt');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const MQTT_SERVER = process.env.MQTT_SERVER;
const MQTT_PORT = parseInt(process.env.MQTT_PORT, 10);
const MQTT_USER = process.env.MQTT_USER;
const MQTT_PASS = process.env.MQTT_PASS;
const MQTT_TOPIC = process.env.MQTT_TOPIC;
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

// ── MQTT ──────────────────────────────────────────────────────────────────────
const client = mqtt.connect(`mqtts://${MQTT_SERVER}:${MQTT_PORT}`, {
  clientId: 'servidor-web-alarma',
  username: MQTT_USER,
  password: MQTT_PASS,
  rejectUnauthorized: true,
});

client.on('connect', () => {
  console.log(`[MQTT] Conectado a ${MQTT_SERVER}:${MQTT_PORT}`);
  client.subscribe(MQTT_TOPIC, (err) => {
    if (err) console.error('[MQTT] Error al suscribir:', err.message);
    else console.log(`[MQTT] Suscrito a ${MQTT_TOPIC}`);
  });
});

client.on('message', (topic, message) => {
  if (topic !== MQTT_TOPIC) return;
  const raw = message.toString();
  let data;
  try {
    data = JSON.parse(raw);
  } catch (_) {
    data = { evento: raw };
  }
  data.timestamp = data.timestamp || new Date().toISOString();
  console.log('[MQTT] Dato:', data);
  io.emit('temperatura', data);
});

client.on('error', (err) => console.error('[MQTT] Error:', err.message));
client.on('offline', () => console.warn('[MQTT] Desconectado del broker'));

// ── Socket.IO ─────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('[WS] Cliente conectado:', socket.id);
  socket.on('disconnect', () => console.log('[WS] Cliente desconectado:', socket.id));
});

server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
