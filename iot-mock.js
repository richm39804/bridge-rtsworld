// iot-mock.js - FIXED VERSION
const ethers = require('ethers');
const http = require('http');

const deviceWallet = ethers.Wallet.createRandom();
const deviceId = `esp32_${deviceWallet.address.slice(2, 8)}`;

console.log(`📡 Device Initialized: ${deviceId}`);
console.log(`🔑 Public Address: ${deviceWallet.address}`);
console.log(`🌉 Connecting to Oracle at http://localhost:3001...`);
console.log(`⏳ Sending telemetry every 5 seconds...\n`);

async function sendTelemetry() {
  try {
    const temperature = (20 + Math.random() * 10).toFixed(2);
    const humidity = (40 + Math.random() * 20).toFixed(2);
    const timestamp = Date.now().toString();
    
    // Raw data for signing (NO prefixes)
    const rawData = `TEMP:${temperature}C | HUM:${humidity}%`;
    
    // Message to sign (must match server EXACTLY)
    const message = `Bridge RTS Move: ${rawData} | Time: ${timestamp}`;
    
    // Sign the message
    const signature = await deviceWallet.signMessage(message);
    
    // Payload: send rawData (not prefixed) so server can reconstruct message
    const payload = JSON.stringify({
      player: deviceWallet.address,
      moveData: rawData,  // ← Send RAW, no "IoT Telemetry:" prefix
      timestamp,
      signature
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
          console.log(`✅ [${new Date().toLocaleTimeString()}] ${deviceId} sent: ${rawData}`);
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