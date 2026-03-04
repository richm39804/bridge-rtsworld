const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { ethers } = require('ethers');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));
app.use(express.json());

const verifiedMoves = [];

app.post('/api/submit-move', (req, res) => {
  const { player, moveData, timestamp, signature, lat, lng } = req.body;
  
  try {
    // Reconstruct message EXACTLY as client signed it
    const message = `Bridge RTS Move: ${moveData} | Time: ${timestamp}`;
    
    // Verify signature
    const recoveredAddress = ethers.verifyMessage(message, signature);
    
    // Check address match
    const isValid = recoveredAddress.toLowerCase() === player.toLowerCase();
    
    if (!isValid) {
      return res.status(401).json({ success: false, error: "Signature mismatch" });
    }

    // 🗺️ SPATIAL ZONE VALIDATION
    const allowedZones = [
      { name: "New York HQ", lat: 40.7128, lng: -74.0060, radius: 50 },
      { name: "London Office", lat: 51.5074, lng: -0.1278, radius: 50 },
      { name: "Tokyo Datacenter", lat: 35.6762, lng: 139.6503, radius: 50 }
    ];

    let zoneStatus = { verified: false, zone: null, distance: null };
    
    if (lat !== undefined && lng !== undefined) {
      for (const zone of allowedZones) {
        const distance = calculateDistance(lat, lng, zone.lat, zone.lng);
        if (distance <= zone.radius) {
          zoneStatus = { verified: true, zone: zone.name, distance: distance.toFixed(2) };
          break;
        }
      }
      
      if (!zoneStatus.verified) {
        console.log(`❌ ZONE REJECTED: ${recoveredAddress.slice(0,10)}... at (${lat}, ${lng})`);
        return res.status(403).json({ 
          success: false, 
          error: "Location outside allowed zones",
          zoneStatus 
        });
      }
    }

    // Optional: Add display prefix for UI/logging ONLY (after verification)
    const displayMoveData = zoneStatus.verified 
      ? `📍 [${zoneStatus.zone}] ${moveData}` 
      : `IoT Telemetry: ${moveData}`;

    const verifiedMove = {
      id: verifiedMoves.length + 1,
      player: recoveredAddress,
      moveData: displayMoveData,
      signature: signature.slice(0, 20) + '...',
      timestamp: new Date().toISOString(),
      status: 'CRYPTO_VERIFIED',
      location: zoneStatus.verified ? `${lat}, ${lng}` : 'N/A',
      zone: zoneStatus.zone
    };
    
    verifiedMoves.push(verifiedMove);
    io.emit('move-verified', verifiedMove);
    
    console.log(`✅ Crypto + Zone Verified: ${recoveredAddress} | ${displayMoveData}`);
    res.json({ success: true, move: verifiedMove, zoneStatus });
    
  } catch (error) {
    console.error("Verification error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 🗺️ Haversine formula for distance calculation (km)
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c * 1000; // Convert to meters
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

app.get('/api/moves', (req, res) => {
  res.json(verifiedMoves);
});

io.on('connection', (socket) => {
  console.log('🔮 Oracle client connected');
  socket.emit('init-moves', verifiedMoves);
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🌉 Bridge Oracle (Crypto Level) running on http://localhost:${PORT}`);
});