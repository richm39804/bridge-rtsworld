// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract GameOracle {
    address public owner;
    mapping(bytes32 => bool) public processedMoves;
    mapping(address => uint256) public playerScore;
    
    // 🗺️ Spatial Zones
    struct Zone {
        string name;
        int256 lat;
        int256 lng;
        uint256 radiusKm;
        bool active;
    }
    Zone[] public zones;
    
    // 🎮 Game State
    struct Unit {
        uint256 unitId;
        int256 x;
        int256 y;
        address owner;
        bool active;
    }
    mapping(address => mapping(uint256 => Unit)) public playerUnits;
    
    event MoveSubmitted(
        address indexed player,
        bytes32 moveHash,
        string moveData,
        uint256 timestamp,
        string zone
    );
    event ZoneAdded(string name, int256 lat, int256 lng, uint256 radiusKm);
    event UnitMoved(address indexed player, uint256 unitId, int256 x, int256 y);

    constructor() {
        owner = msg.sender;
        // Add default zones (coordinates * 1e6 for precision)
        _addZone("New York HQ", 40712800, -74006000, 50);
        _addZone("London Office", 51507400, -127800, 50);
        _addZone("Tokyo Datacenter", 35676200, 139650300, 50);
    }

    function _addZone(string memory name, int256 lat, int256 lng, uint256 radiusKm) internal {
        zones.push(Zone(name, lat, lng, radiusKm, true));
        emit ZoneAdded(name, lat, lng, radiusKm);
    }

    // Submit a verified move (signature pre-verified off-chain)
    function submitMove(
        bytes32 moveHash,
        string calldata moveData,
        uint256 timestamp,
        string calldata zoneName
    ) external {
        require(!processedMoves[moveHash], "Move already processed");
        require(timestamp > block.timestamp - 1 hours, "Timestamp too old");
        
        processedMoves[moveHash] = true;
        playerScore[msg.sender] += 1;
        
        emit MoveSubmitted(msg.sender, moveHash, moveData, timestamp, zoneName);
    }

    // Parse and update unit position
    function updateUnitPosition(
        uint256 unitId,
        int256 x,
        int256 y
    ) external {
        require(x >= 0 && x <= 9, "X out of bounds");
        require(y >= 0 && y <= 9, "Y out of bounds");
        
        playerUnits[msg.sender][unitId] = Unit({
            unitId: unitId,
            x: x,
            y: y,
            owner: msg.sender,
            active: true
        });
        
        emit UnitMoved(msg.sender, unitId, x, y);
    }

    // Owner-only: Add new zones
    function addZone(string memory name, int256 lat, int256 lng, uint256 radiusKm) external {
        require(msg.sender == owner, "Only owner");
        _addZone(name, lat, lng, radiusKm);
    }

    // Get zone count
    function getZoneCount() external view returns (uint256) {
        return zones.length;
    }

    // Get player score
    function getScore(address player) external view returns (uint256) {
        return playerScore[player];
    }
}