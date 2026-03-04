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
  const { player, moveData, timestamp, signature } = req.body;
  
  try {
    // Reconstruct message EXACTLY as client signed it
    // moveData here is the RAW data from client (no prefixes)
    const message = `Bridge RTS Move: ${moveData} | Time: ${timestamp}`;
    
    // Verify signature
    const recoveredAddress = ethers.verifyMessage(message, signature);
    
    // Check address match
    const isValid = recoveredAddress.toLowerCase() === player.toLowerCase();
    
    if (!isValid) {
      console.log(`❌ MISMATCH: recovered=${recoveredAddress}, claimed=${player}`);
      return res.status(401).json({ success: false, error: "Signature mismatch" });
    }

    // Optional: Add display prefix for UI/logging ONLY (after verification)
    const displayMoveData = `IoT Telemetry: ${moveData}`;

    const verifiedMove = {
      id: verifiedMoves.length + 1,
      player: recoveredAddress,
      moveData: displayMoveData,  // ← Prefix added for display only
      signature: signature.slice(0, 20) + '...',
      timestamp: new Date().toISOString(),
      status: 'CRYPTO_VERIFIED'
    };
    
    verifiedMoves.push(verifiedMove);
    io.emit('move-verified', verifiedMove);
    
    console.log(`✅ Crypto Verified: ${recoveredAddress} | ${displayMoveData}`);
    res.json({ success: true, move: verifiedMove });
    
  } catch (error) {
    console.error("Verification error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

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