// iot-mock.js - WITH SPATIAL COORDINATES
const ethers = require('ethers');
const http = require('http');

const deviceWallet = ethers.Wallet.createRandom();
const deviceId = `esp32_${deviceWallet.address.slice(2, 8)}`;

// 🗺️ Simulate device location (New York HQ zone)
const DEVICE_LAT = 40.7128;
const DEVICE_LNG = -74.0060;

console.log(`📡 Device Initialized: ${deviceId}`);
console.log(`🔑 Public Address: ${deviceWallet.address}`);
console.log(`📍 Location: ${DEVICE_LAT}, ${DEVICE_LNG} (New York HQ Zone)`);
console.log(`🌉 Connecting to Oracle at http://localhost:3001...`);
console.log(`⏳ Sending telemetry every 5 seconds...\n`);

async function sendTelemetry() {
  try {
    const temperature = (20 + Math.random() * 10).toFixed(2);
    const humidity = (40 + Math.random() * 20).toFixed(2);
    const timestamp = Date.now().toString();
    
    const rawData = `TEMP:${temperature}C | HUM:${humidity}%`;
    const message = `Bridge RTS Move: ${rawData} | Time: ${timestamp}`;
    
    const signature = await deviceWallet.signMessage(message);
    
    const payload = JSON.stringify({
      player: deviceWallet.address,
      moveData: rawData,
      timestamp,
      signature,
      lat: DEVICE_LAT,  // ← Add coordinates
      lng: DEVICE_LNG
    });
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/submit-move',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          const result = JSON.parse(data);
          console.log(`✅ [${new Date().toLocaleTimeString()}] ${deviceId} | Zone: ${result.zoneStatus?.zone || 'N/A'} | ${rawData}`);
        } else {
          console.log(`❌ [${new Date().toLocaleTimeString()}] Error ${res.statusCode}: ${data}`);
        }
      });
    });
    
    req.on('error', (e) => {
      console.log(`❌ Request error: ${e.message}`);
    });
    
    req.write(payload);
    req.end();
    
  } catch (error) {
    console.error('Mock error:', error);
  }
}

setInterval(sendTelemetry, 5000);
sendTelemetry();