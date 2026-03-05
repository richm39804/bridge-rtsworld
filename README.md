# 🌉 Bridge RTS World

Cryptographic trust layer for real-time strategy games + IoT devices.

## Features
- ✅ Ethereum signature verification (ethers.js)
- 🗺️ Spatial zone validation (Haversine distance)
- 🎮 10x10 RTS game grid with real-time updates
- 📡 IoT device mock (ESP32-compatible)
- ⛓️ Hardhat deployment to Sepolia testnet

## Quick Start
```bash
# Install dependencies
npm install

# Start backend
node server.js

# Start frontend
cd frontend && npm run dev

# Deploy contract (localhost)
cd contracts && npx hardhat node  # Terminal 1
cd contracts && npx hardhat run scripts/deploy.js --network localhost  # Terminal 2
