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
        uint256 totalROIDistributed,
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
    
    // Simple function: get user status
    function getUserStatus(address _user) external view returns (
        bool isRegistered,
        bool isActivated,
        uint256 activationLevel,
        bool isRootLeader,
        bool eligibleForGlobal
    ) {
        (,, uint256 level, address referrer, bool rootLeader,,,,,bool eligible, bool activated,) = speedTrack.getUser(_user);
        isRegistered = referrer != address(0) || rootLeader || _user == speedTrack.owner();
        isActivated = activated;
        activationLevel = level;
        isRootLeader = rootLeader;
        eligibleForGlobal = eligible;
    }
    
    // Simple function: get user financials
    function getUserFinancials(address _user) external view returns (
        uint256 investedAmount,
        uint256 capitalReturned,
        uint256 virtualROIBalance,
        uint256 activeInvestment
    ) {
        (,,,,, uint256 invested, uint256 capReturned, uint256 virtualROI,,,,) = speedTrack.getUser(_user);
        investedAmount = invested;
        capitalReturned = capReturned;
        virtualROIBalance = virtualROI;
        activeInvestment = invested > capReturned ? invested - capReturned : 0;
    }
    
    // Simple function: get global pool meta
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
    
    // Simple function: get root leader's personal pool info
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
    
    // Simple function: get user's assigned pool (for non-root-leaders)
    function getAssignedPool(address _user) external view returns (
        address rootLeader,
        uint256 poolIndex,
        uint256 poolSize,
        uint256 poolFilled,
        bool isGlobalPool
    ) {
        rootLeader = speedTrack.findRootLeader(_user);
        if (rootLeader == address(0)) return (address(0), 0, 0, 0, false);
        
        (,,,, bool leaderIsRoot,,,,,bool leaderEligible,,) = speedTrack.getUser(rootLeader);
        
        if (leaderEligible) {
            isGlobalPool = true;
            poolIndex = speedTrack.currentGlobalPoolIndex();
            (poolSize, poolFilled,,,,) = speedTrack.getPoolInfo(poolIndex);
        } else if (leaderIsRoot) {
            uint256 cnt = speedTrack.getRootLeaderPoolCount(rootLeader);
            if (cnt > 0) {
                poolIndex = speedTrack.rootLeaderPools(rootLeader, cnt - 1);
                (poolSize, poolFilled,,,,) = speedTrack.getPoolInfo(poolIndex);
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
