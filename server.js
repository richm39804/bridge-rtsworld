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
    const message = `Bridge RTS Move: ${moveData} | Time: ${timestamp}`;
    const messageBytes = ethers.toUtf8Bytes(message);
    const messageHash = ethers.hashMessage(messageBytes);
    const recoveredAddress = ethers.recoverAddress(messageHash, signature);
    
    const isValid = recoveredAddress.toLowerCase() === player.toLowerCase();
    
    if (!isValid) {
      return res.status(401).json({ success: false, error: "Signature mismatch" });
    }

    const verifiedMove = {
      id: verifiedMoves.length + 1,
      player: recoveredAddress,
      moveData,
      signature: signature.slice(0, 20) + '...',
      recoveredAddress,
      timestamp: new Date().toISOString(),
      status: 'CRYPTO_VERIFIED'
    };
    
    verifiedMoves.push(verifiedMove);
    io.emit('move-verified', verifiedMove);
    
    console.log(`✅ Crypto Verified: ${recoveredAddress} submitted ${moveData}`);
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