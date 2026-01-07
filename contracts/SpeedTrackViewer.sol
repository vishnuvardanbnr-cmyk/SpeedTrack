// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISpeedTrack {
    function getUser(address _user) external view returns (
        string memory name,
        string memory email,
        uint256 activationLevel,
        address referrer,
        bool isRootLeader,
        uint256 investedAmount,
        uint256 capitalReturned,
        uint256 virtualROIBalance,
        uint256 rewardPoints,
        bool eligibleForGlobal,
        bool isActivated,
        bool profileCompleted
    );
    
    function activationFees(uint256 index) external view returns (uint256);
    function currentGlobalPoolIndex() external view returns (uint256);
    function currentGlobalPoolNumber() external view returns (uint256);
    function globalPoolNumber(uint256 poolIndex) external view returns (uint256);
    function previousGlobalPoolIndex(uint256 poolIndex) external view returns (uint256);
    function rootLeaderPools(address leader, uint256 index) external view returns (uint256);
    function getRootLeaderPoolCount(address leader) external view returns (uint256);
    function findRootLeader(address user) external view returns (address);
    function owner() external view returns (address);
    function DECIMALS() external view returns (uint256);
    function NO_POOL() external view returns (uint256);
    
    function getPoolInfo(uint256 _poolIndex) external view returns (
        uint256 size,
        uint256 currentFilled,
        bool isFull,
        bool isGlobal,
        address poolOwner
    );
}

contract SpeedTrackViewer {
    ISpeedTrack public speedTrack;
    
    constructor(address _speedTrack) {
        speedTrack = ISpeedTrack(_speedTrack);
    }
    
    // Returns: isRegistered, isActivated, activationLevel, isRootLeader
    function getUserStatus(address _user) external view returns (
        bool isRegistered,
        bool isActivated,
        uint256 activationLevel,
        bool isRootLeader
    ) {
        (,, uint256 level, address referrer, bool rootLeader,,,,,, bool activated,) = speedTrack.getUser(_user);
        isRegistered = referrer != address(0) || rootLeader || _user == speedTrack.owner();
        isActivated = activated;
        activationLevel = level;
        isRootLeader = rootLeader;
    }
    
    // Returns: referrer, eligibleForGlobal
    function getUserReferralInfo(address _user) external view returns (
        address referrer,
        bool eligibleForGlobal
    ) {
        (,,, referrer,,,,,,eligibleForGlobal,,) = speedTrack.getUser(_user);
    }
    
    // Returns: investedAmount, capitalReturned, activeInvestment
    function getUserFinancials(address _user) external view returns (
        uint256 investedAmount,
        uint256 capitalReturned,
        uint256 activeInvestment
    ) {
        (,,,,, investedAmount, capitalReturned,,,,,) = speedTrack.getUser(_user);
        activeInvestment = investedAmount > capitalReturned ? investedAmount - capitalReturned : 0;
    }
    
    // Returns: virtualROIBalance, rewardPoints
    function getUserBalances(address _user) external view returns (
        uint256 virtualROIBalance,
        uint256 rewardPoints
    ) {
        (,,,,,,,virtualROIBalance, rewardPoints,,,) = speedTrack.getUser(_user);
    }
    
    // Returns: poolIndex, poolNumber, size, filled
    function getGlobalPoolMeta() external view returns (
        uint256 poolIndex,
        uint256 poolNumber,
        uint256 size,
        uint256 filled
    ) {
        poolIndex = speedTrack.currentGlobalPoolIndex();
        poolNumber = speedTrack.currentGlobalPoolNumber();
        (size, filled,,,) = speedTrack.getPoolInfo(poolIndex);
    }
    
    // For root leaders: poolCount, latestPoolIndex, latestPoolSize, latestPoolFilled
    function getRootLeaderPoolMeta(address _leader) external view returns (
        uint256 poolCount,
        uint256 latestPoolIndex,
        uint256 latestPoolSize,
        uint256 latestPoolFilled
    ) {
        poolCount = speedTrack.getRootLeaderPoolCount(_leader);
        if (poolCount > 0) {
            latestPoolIndex = speedTrack.rootLeaderPools(_leader, poolCount - 1);
            (latestPoolSize, latestPoolFilled,,,) = speedTrack.getPoolInfo(latestPoolIndex);
        }
    }
    
    // For regular users: finds their assigned pool info
    // Returns: rootLeader, isGlobalPool, poolIndex, poolSize, poolFilled
    function getAssignedPool(address _user) external view returns (
        address rootLeader,
        bool isGlobalPool,
        uint256 poolIndex,
        uint256 poolSize,
        uint256 poolFilled
    ) {
        rootLeader = speedTrack.findRootLeader(_user);
        if (rootLeader == address(0)) return (address(0), false, 0, 0, 0);
        
        (,,,, bool leaderIsRoot,,,,, bool leaderEligible,,) = speedTrack.getUser(rootLeader);
        
        if (leaderEligible) {
            isGlobalPool = true;
            poolIndex = speedTrack.currentGlobalPoolIndex();
            (poolSize, poolFilled,,,) = speedTrack.getPoolInfo(poolIndex);
        } else if (leaderIsRoot) {
            uint256 cnt = speedTrack.getRootLeaderPoolCount(rootLeader);
            if (cnt > 0) {
                poolIndex = speedTrack.rootLeaderPools(rootLeader, cnt - 1);
                (poolSize, poolFilled,,,) = speedTrack.getPoolInfo(poolIndex);
            }
        }
    }
    
    // Get activation fee for a level (1-5)
    function getActivationFee(uint256 _level) external view returns (uint256) {
        if (_level == 0 || _level > 5) return 0;
        return speedTrack.activationFees(_level - 1) * speedTrack.DECIMALS();
    }
    
    function setSpeedTrack(address _speedTrack) external {
        speedTrack = ISpeedTrack(_speedTrack);
    }
}
