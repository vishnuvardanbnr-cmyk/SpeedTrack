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
    
    struct UserBaseInfo {
        bool isRegistered;
        bool isActivated;
        uint256 activationLevel;
        uint256 activationAmount;
        address referrer;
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

    struct UserInvestmentInfo {
        uint256 currentPoolIndex;
        uint256 currentPoolInvestment;
        uint256 totalInvested;
        uint256 capitalReturned;
        uint256 activeInvestment;
    }
    
    constructor(address _speedTrack) {
        speedTrack = ISpeedTrack(_speedTrack);
    }
    
    // Helper to get basic user flags
    function _getUserFlags(address _user) internal view returns (
        bool isRootLeader,
        bool eligibleForGlobal,
        bool isActivated,
        address referrer,
        uint256 activationLevel
    ) {
        (
            ,, // name, email
            activationLevel,
            referrer,
            isRootLeader,
            ,,,,
            eligibleForGlobal,
            isActivated,
        ) = speedTrack.getUser(_user);
    }
    
    // Helper to get investment amounts
    function _getUserAmounts(address _user) internal view returns (
        uint256 investedAmount,
        uint256 capitalReturned
    ) {
        (
            ,,,,,
            investedAmount,
            capitalReturned,
            ,,,,
        ) = speedTrack.getUser(_user);
    }
    
    function getUserBaseInfo(address _user) external view returns (UserBaseInfo memory info) {
        (
            bool isRootLeader,
            bool eligibleForGlobal,
            bool isActivated,
            address referrer,
            uint256 activationLevel
        ) = _getUserFlags(_user);
        
        info.isRegistered = referrer != address(0) || isRootLeader || _user == speedTrack.owner();
        info.isActivated = isActivated;
        info.activationLevel = activationLevel;
        
        if (activationLevel > 0 && activationLevel <= 5) {
            info.activationAmount = speedTrack.activationFees(activationLevel - 1) * speedTrack.DECIMALS();
        }
        
        info.referrer = referrer;
        info.isRootLeader = isRootLeader;
        
        return info;
    }

    function getUserCurrentPoolInfo(address _user) external view returns (UserPoolInfo memory info) {
        (
            bool isRootLeader,
            bool eligibleForGlobal,
            ,
            ,
        ) = _getUserFlags(_user);
        
        info.isRootLeader = isRootLeader;
        info.eligibleForGlobal = eligibleForGlobal;
        
        uint256 globalPoolIdx = speedTrack.currentGlobalPoolIndex();
        (uint256 globalSize, uint256 globalFilled,,,) = speedTrack.getPoolInfo(globalPoolIdx);
        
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
                (uint256 pSize, uint256 pFilled,,,) = speedTrack.getPoolInfo(idx);
                info.personalPoolSize = pSize;
                info.personalPoolFilled = pFilled;
            }
            info.showGlobalPool = eligibleForGlobal;
        } else {
            _populateAssignedPool(info, _user, globalPoolIdx, globalSize, globalFilled);
        }
        return info;
    }
    
    function _populateAssignedPool(
        UserPoolInfo memory info,
        address _user,
        uint256 globalPoolIdx,
        uint256 globalSize,
        uint256 globalFilled
    ) internal view {
        address rootLeader = speedTrack.findRootLeader(_user);
        info.assignedRootLeader = rootLeader;
        
        if (rootLeader != address(0)) {
            (bool leaderIsRoot, bool leaderEligible,,,) = _getUserFlags(rootLeader);
            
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
                    (uint256 aSize, uint256 aFilled,,,) = speedTrack.getPoolInfo(idx);
                    info.assignedPoolSize = aSize;
                    info.assignedPoolFilled = aFilled;
                }
            }
        }
    }

    function getUserInvestmentInfo(address _user) external view returns (UserInvestmentInfo memory info) {
        (
            bool isRootLeader,
            bool eligibleForGlobal,
            ,,
        ) = _getUserFlags(_user);
        
        (
            uint256 investedAmount,
            uint256 capitalReturned
        ) = _getUserAmounts(_user);
        
        uint256 globalPoolIdx = speedTrack.currentGlobalPoolIndex();
        
        if (isRootLeader) {
            if (eligibleForGlobal) {
                info.currentPoolIndex = globalPoolIdx;
            } else {
                uint256 poolCount = speedTrack.getRootLeaderPoolCount(_user);
                if (poolCount > 0) {
                    info.currentPoolIndex = speedTrack.rootLeaderPools(_user, poolCount - 1);
                }
            }
        } else {
            info.currentPoolIndex = _findUserCurrentPool(_user, globalPoolIdx);
        }
        
        info.totalInvested = investedAmount;
        info.capitalReturned = capitalReturned;
        info.activeInvestment = investedAmount > capitalReturned ? investedAmount - capitalReturned : 0;
        
        return info;
    }
    
    function _findUserCurrentPool(address _user, uint256 globalPoolIdx) internal view returns (uint256) {
        address rootLeader = speedTrack.findRootLeader(_user);
        if (rootLeader == address(0)) return 0;
        
        (, bool leaderEligible,,,) = _getUserFlags(rootLeader);
        
        if (leaderEligible) {
            return globalPoolIdx;
        } else {
            uint256 poolCount = speedTrack.getRootLeaderPoolCount(rootLeader);
            if (poolCount > 0) {
                return speedTrack.rootLeaderPools(rootLeader, poolCount - 1);
            }
        }
        return 0;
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
        (size, filled,,,) = speedTrack.getPoolInfo(poolIndex);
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
