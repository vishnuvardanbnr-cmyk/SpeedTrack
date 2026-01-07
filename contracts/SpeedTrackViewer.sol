// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISpeedTrack {
    function currentGlobalPoolIndex() external view returns (uint256);
    function currentGlobalPoolNumber() external view returns (uint256);
    function rootLeaderPools(address leader, uint256 index) external view returns (uint256);
    function getRootLeaderPoolCount(address leader) external view returns (uint256);
    function activationFees(uint256 index) external view returns (uint256);
    function DECIMALS() external view returns (uint256);
    
    function getPoolInfo(uint256 _poolIndex) external view returns (
        uint256 size,
        uint256 currentFilled,
        bool isGlobal,
        address poolOwner,
        uint256 unpaidCapital,
        uint256 queueLength
    );
}

contract SpeedTrackViewer {
    ISpeedTrack public speedTrack;
    
    constructor(address _speedTrack) {
        speedTrack = ISpeedTrack(_speedTrack);
    }
    
    function getGlobalPoolMeta() external view returns (
        uint256 poolIndex,
        uint256 poolNumber,
        uint256 size,
        uint256 filled
    ) {
        poolIndex = speedTrack.currentGlobalPoolIndex();
        poolNumber = speedTrack.currentGlobalPoolNumber();
        (size, filled,,,,) = speedTrack.getPoolInfo(poolIndex);
    }
    
    function getRootLeaderPoolMeta(address _leader) external view returns (
        uint256 poolCount,
        uint256 latestPoolIndex,
        uint256 latestPoolSize,
        uint256 latestPoolFilled
    ) {
        poolCount = speedTrack.getRootLeaderPoolCount(_leader);
        if (poolCount > 0) {
            latestPoolIndex = speedTrack.rootLeaderPools(_leader, poolCount - 1);
            (latestPoolSize, latestPoolFilled,,,,) = speedTrack.getPoolInfo(latestPoolIndex);
        }
    }
    
    function getActivationFee(uint256 _level) external view returns (uint256) {
        if (_level == 0 || _level > 5) return 0;
        return speedTrack.activationFees(_level - 1) * speedTrack.DECIMALS();
    }
    
    function setSpeedTrack(address _speedTrack) external {
        speedTrack = ISpeedTrack(_speedTrack);
    }
}
