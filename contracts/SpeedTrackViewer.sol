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
    
    struct UserBaseInfo {
        bool isRegistered;
        bool isActivated;
        uint256 activationLevel;
        uint256 activationAmount;
        address referrer;
        uint256 referrerType;
        bool isRootLeader;
    }

    struct UserPoolInfo {
        bool isRootLeader;
        bool eligibleForGlobal;
        bool hasPersonalPool;
        uint256 personalPoolIndex;
        uint256 personalPoolCount;
        uint256 personalPoolSize;
        uint256 personalPoolFilled;
        bool showGlobalPool;
        uint256 globalPoolIndex;
        uint256 globalPoolNumber;
        uint256 globalPoolSize;
        uint256 globalPoolFilled;
        address assignedRootLeader;
        uint256 assignedPoolIndex;
        uint256 assignedPoolSize;
        uint256 assignedPoolFilled;
    }
    
    constructor(address _speedTrack) {
        speedTrack = ISpeedTrack(_speedTrack);
    }
    
    function getUserBaseInfo(address _user) external view returns (UserBaseInfo memory info) {
        (
            ,, // name, email
            uint256 activationLevel,
            address referrer,
            bool isRootLeader,
            ,,,, // investedAmount, capitalReturned, virtualROIBalance, totalROIDistributed
            , // eligibleForGlobal
            bool isActivated,
            // profileCompleted
        ) = speedTrack.getUser(_user);
        
        info.isRegistered = referrer != address(0) || isRootLeader || _user == speedTrack.owner();
        info.isActivated = isActivated;
        info.activationLevel = activationLevel;
        
        if (activationLevel > 0 && activationLevel <= 5) {
            info.activationAmount = speedTrack.activationFees(activationLevel - 1) * speedTrack.DECIMALS();
        }
        
        info.referrer = referrer;
        info.referrerType = 0;
        info.isRootLeader = isRootLeader;
    }

    function getUserCurrentPoolInfo(address _user) external view returns (UserPoolInfo memory info) {
        (
            ,,, // name, email, activationLevel
            ,  // referrer
            bool isRootLeader,
            ,,,, // investedAmount, capitalReturned, virtualROIBalance, totalROIDistributed
            bool eligibleForGlobal,
            ,  // isActivated
               // profileCompleted
        ) = speedTrack.getUser(_user);
        
        info.isRootLeader = isRootLeader;
        info.eligibleForGlobal = eligibleForGlobal;
        
        // Get global pool info
        uint256 globalPoolIdx = speedTrack.currentGlobalPoolIndex();
        (uint256 globalSize, uint256 globalFilled,,,,) = speedTrack.getPoolInfo(globalPoolIdx);
        
        info.globalPoolIndex = globalPoolIdx;
        info.globalPoolNumber = speedTrack.currentGlobalPoolNumber();
        info.globalPoolSize = globalSize;
        info.globalPoolFilled = globalFilled;
        
        if (isRootLeader) {
            uint256 personalPoolCount = speedTrack.getRootLeaderPoolCount(_user);
            info.hasPersonalPool = personalPoolCount > 0;
            info.personalPoolCount = personalPoolCount;
            if (personalPoolCount > 0) {
                uint256 idx = speedTrack.rootLeaderPools(_user, personalPoolCount - 1);
                info.personalPoolIndex = idx;
                (uint256 pSize, uint256 pFilled,,,,) = speedTrack.getPoolInfo(idx);
                info.personalPoolSize = pSize;
                info.personalPoolFilled = pFilled;
            }
            info.showGlobalPool = eligibleForGlobal;
        } else {
            address rootLeader = speedTrack.findRootLeader(_user);
            info.assignedRootLeader = rootLeader;
            if (rootLeader != address(0)) {
                (,,,, bool leaderIsRoot,,,,,bool leaderEligible,,) = speedTrack.getUser(rootLeader);
                
                if (leaderEligible) {
                    info.showGlobalPool = true;
                    info.assignedPoolIndex = globalPoolIdx;
                    info.assignedPoolSize = globalSize;
                    info.assignedPoolFilled = globalFilled;
                } else if (leaderIsRoot) {
                    uint256 cnt = speedTrack.getRootLeaderPoolCount(rootLeader);
                    if (cnt > 0) {
                        uint256 idx = speedTrack.rootLeaderPools(rootLeader, cnt - 1);
                        info.assignedPoolIndex = idx;
                        (uint256 aSize, uint256 aFilled,,,,) = speedTrack.getPoolInfo(idx);
                        info.assignedPoolSize = aSize;
                        info.assignedPoolFilled = aFilled;
                    }
                }
            }
        }
    }

    function getUserInvestmentInfo(address _user) external view returns (
        uint256 currentPoolIndex,
        uint256 currentPoolInvestment,
        uint256 totalInvested,
        uint256 capitalReturned,
        uint256 activeInvestment
    ) {
        (
            ,,, // name, email, activationLevel
            ,   // referrer
            bool isRootLeader,
            uint256 investedAmount,
            uint256 capReturned,
            ,,  // virtualROIBalance, totalROIDistributed
            bool eligibleForGlobal,
            ,   // isActivated
                // profileCompleted
        ) = speedTrack.getUser(_user);
        
        uint256 globalPoolIdx = speedTrack.currentGlobalPoolIndex();
        
        if (isRootLeader) {
            if (eligibleForGlobal) {
                currentPoolIndex = globalPoolIdx;
            } else {
                uint256 poolCount = speedTrack.getRootLeaderPoolCount(_user);
                if (poolCount > 0) {
                    currentPoolIndex = speedTrack.rootLeaderPools(_user, poolCount - 1);
                }
            }
        } else {
            address rootLeader = speedTrack.findRootLeader(_user);
            if (rootLeader != address(0)) {
                (,,,, bool leaderIsRoot,,,,,bool leaderEligible,,) = speedTrack.getUser(rootLeader);
                
                if (leaderEligible) {
                    currentPoolIndex = globalPoolIdx;
                } else if (leaderIsRoot) {
                    uint256 poolCount = speedTrack.getRootLeaderPoolCount(rootLeader);
                    if (poolCount > 0) {
                        currentPoolIndex = speedTrack.rootLeaderPools(rootLeader, poolCount - 1);
                    }
                }
            }
        }
        
        totalInvested = investedAmount;
        capitalReturned = capReturned;
        activeInvestment = investedAmount > capReturned ? investedAmount - capReturned : 0;
    }
    
    function getGlobalPoolStatus() external view returns (
        uint256 poolIndex,
        uint256 poolNumber,
        uint256 size,
        uint256 filled,
        uint256 prevPoolIndex,
        uint256 prevPoolNumber
    ) {
        poolIndex = speedTrack.currentGlobalPoolIndex();
        poolNumber = speedTrack.currentGlobalPoolNumber();
        (size, filled,,,,) = speedTrack.getPoolInfo(poolIndex);
        prevPoolIndex = speedTrack.previousGlobalPoolIndex(poolIndex);
        uint256 noPool = speedTrack.NO_POOL();
        if (prevPoolIndex != noPool) {
            prevPoolNumber = speedTrack.globalPoolNumber(prevPoolIndex);
        }
    }
    
    function setSpeedTrack(address _speedTrack) external {
        speedTrack = ISpeedTrack(_speedTrack);
    }
}
