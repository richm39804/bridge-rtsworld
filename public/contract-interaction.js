// Contract ABI (minimal - add more as needed)
const CONTRACT_ABI = [
  "function submitMove(bytes32 moveHash, string calldata moveData, uint256 timestamp, string calldata zoneName) external",
  "function updateUnitPosition(uint256 unitId, int256 x, int256 y) external",
  "function playerScore(address) external view returns (uint256)",
  "event MoveSubmitted(address indexed player, bytes32 moveHash, string moveData, uint256 timestamp, string zone)"
];

let contract = null;
let provider = null;

// Initialize contract connection
export function initContract(contractAddress, signer) {
  provider = new ethers.BrowserProvider(window.ethereum);
  contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
  console.log(`🔗 Contract connected: ${contractAddress}`);
  return contract;
}

// Submit move to blockchain
export async function submitMoveOnChain(moveData, timestamp, zoneName) {
  if (!contract) throw new Error("Contract not initialized");
  
  const message = `Bridge RTS Move: ${moveData} | Time: ${timestamp}`;
  const messageBytes = ethers.toUtf8Bytes(message);
  const messageHash = ethers.keccak256(messageBytes);
  
  const tx = await contract.submitMove(messageHash, moveData, timestamp, zoneName);
  await tx.wait();
  
  console.log(`✅ Move submitted on-chain: ${tx.hash}`);
  return tx.hash;
}

// Update unit position on-chain
export async function updateUnitPositionOnChain(unitId, x, y) {
  if (!contract) throw new Error("Contract not initialized");
  
  const tx = await contract.updateUnitPosition(unitId, x, y);
  await tx.wait();
  
  console.log(`✅ Unit position updated: ${tx.hash}`);
  return tx.hash;
}

// Get player score
export async function getPlayerScore(playerAddress) {
  if (!contract) throw new Error("Contract not initialized");
  
  const score = await contract.playerScore(playerAddress);
  return Number(score);
}

// Listen for MoveSubmitted events
export function onMoveSubmitted(callback) {
  if (!contract) throw new Error("Contract not initialized");
  
  contract.on("MoveSubmitted", (player, moveHash, moveData, timestamp, zone) => {
    callback({ player, moveHash, moveData, timestamp: Number(timestamp), zone });
  });
}