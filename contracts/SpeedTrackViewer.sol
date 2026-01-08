// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISpeedTrack {
    enum TxType { Investment, Refund, LevelIncome, ROIClaim, Activation, Deposit, Withdraw }
    
    function currentGlobalPoolIndex() external view returns (uint256);
    function currentGlobalPoolNumber() external view returns (uint256);
    function globalPoolNumber(uint256 poolIndex) external view returns (uint256);
    function activationFees(uint256 index) external view returns (uint256);
    function maxInvestments(uint256 index) external view returns (uint256);
    function DECIMALS() external view returns (uint256);
    function bonusPoolBalance() external view returns (uint256);
    function totalTeamSize(address user) external view returns (uint256);
    function totalLevelIncomeEarned(address user) external view returns (uint256);
    function userToReferralCode(address user) external view returns (string memory);
    function leaderToReferralCode(address leader) external view returns (string memory);
    function referralCodeToUser(string memory code) external view returns (address);
    function referralCodeToLeader(string memory code) external view returns (address);
    function userPoolInvestment(address user, uint256 poolIndex) external view returns (uint256);
    function bonusEligibleAmount(address user) external view returns (uint256);
    
    function getPoolInfo(uint256 _poolIndex) external view returns (
        uint256 size, uint256 currentFilled, bool isGlobal,
        address poolOwner, uint256 unpaidCapital, uint256 queueLength
    );
    
    function getUser(address _user) external view returns (
        string memory name, string memory email, uint256 activationLevel,
        address referrer, bool isRootLeader, uint256 investedAmount,
        uint256 capitalReturned, uint256 virtualROIBalance, uint256 totalROIDistributed,
        bool eligibleForGlobal, bool isActivated, bool profileCompleted
    );
    
    function getTotalPools() external view returns (uint256);
    function getVirtualBalance(address _user) external view returns (uint256);
    function getDirectReferralCount(address _user) external view returns (uint256);
    function getDirectReferralAt(address _user, uint256 _index) external view returns (address);
    function getLevelTeamCountAt(address _user, uint256 _level) external view returns (uint256);
    function getLevelIncomeAt(address _user, uint256 _level) external view returns (uint256);
    function getUserTxRecordCount(address _user) external view returns (uint256);
    function getUserTxRecordAt(address _user, uint256 _index) external view returns (
        uint256 amount, uint256 timestamp, TxType txType, uint256 poolIndex, uint256 level
    );
    function getRootLeaderPoolAt(address _leader, uint256 _index) external view returns (uint256);
    function getRootLeaderPoolCount(address _leader) external view returns (uint256);
    function getPoolInvestment(uint256 _poolIndex, address _investor) external view returns (uint256);
    function getBonusEligibleCount() external view returns (uint256);
    function getBonusEligibleUserAt(uint256 _index) external view returns (address);
    function getPendingBonusCount() external view returns (uint256);
    function getUserPendingBonusCount(address _user) external view returns (uint256);
    function getUserPendingBonusIndexAt(address _user, uint256 _index) external view returns (uint256);
    function pendingBonusEntries(uint256 index) external view returns (
        address investor, uint256 investmentAmount, uint256 deadline, bool fulfilled
    );
}

contract SpeedTrackViewer {
    ISpeedTrack public speedTrack;
    
    constructor(address _speedTrack) {
        speedTrack = ISpeedTrack(_speedTrack);
    }
    
    function setSpeedTrack(address _speedTrack) external {
        speedTrack = ISpeedTrack(_speedTrack);
    }
    
    // ============ GLOBAL POOL VIEWS ============
    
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
    
    // ============ ROOT LEADER POOL VIEWS ============
    
    function getRootLeaderPoolMeta(address _leader) external view returns (
        uint256 poolCount,
        uint256 latestPoolIndex,
        uint256 latestPoolSize,
        uint256 latestPoolFilled
    ) {
        poolCount = speedTrack.getRootLeaderPoolCount(_leader);
        if (poolCount > 0) {
            latestPoolIndex = speedTrack.getRootLeaderPoolAt(_leader, poolCount - 1);
            (latestPoolSize, latestPoolFilled,,,,) = speedTrack.getPoolInfo(latestPoolIndex);
        }
    }
    
    function getActivationFee(uint256 _level) external view returns (uint256) {
        if (_level == 0 || _level > 5) return 0;
        return speedTrack.activationFees(_level - 1);
    }
    
    function getMaxInvestment(uint256 _level) external view returns (uint256) {
        if (_level == 0 || _level > 5) return 0;
        return speedTrack.maxInvestments(_level - 1);
    }
    
    // ============ REFERRAL CODE VIEWS ============
    
    function getUserReferralCode(address _user) external view returns (string memory) {
        return speedTrack.userToReferralCode(_user);
    }
    
    function getReferralCode(address _leader) external view returns (string memory) {
        string memory userCode = speedTrack.userToReferralCode(_leader);
        if (bytes(userCode).length > 0) return userCode;
        return speedTrack.leaderToReferralCode(_leader);
    }
    
    function getAddressFromReferralCode(string memory _code) external view returns (address) {
        address leader = speedTrack.referralCodeToLeader(_code);
        if (leader != address(0)) return leader;
        return speedTrack.referralCodeToUser(_code);
    }
    
    // ============ TEAM VIEWS ============
    
    function getDirectReferrals(address _user) external view returns (address[] memory) {
        uint256 count = speedTrack.getDirectReferralCount(_user);
        address[] memory refs = new address[](count);
        for (uint256 i = 0; i < count; i++) {
            refs[i] = speedTrack.getDirectReferralAt(_user, i);
        }
        return refs;
    }
    
    function getDirectReferralCount(address _user) external view returns (uint256) {
        return speedTrack.getDirectReferralCount(_user);
    }
    
    function getLevelCounts(address _user) external view returns (uint256[12] memory counts) {
        for (uint256 i = 0; i < 12; i++) {
            counts[i] = speedTrack.getLevelTeamCountAt(_user, i);
        }
    }
    
    function getTotalTeamSize(address _user) external view returns (uint256) {
        return speedTrack.totalTeamSize(_user);
    }
    
    function getLevelIncomes(address _user) external view returns (uint256[12] memory incomes) {
        for (uint256 i = 0; i < 12; i++) {
            incomes[i] = speedTrack.getLevelIncomeAt(_user, i);
        }
    }
    
    function getTotalLevelIncome(address _user) external view returns (uint256) {
        return speedTrack.totalLevelIncomeEarned(_user);
    }
    
    // ============ TRANSACTION VIEWS ============
    
    struct TxRecord {
        uint256 amount;
        uint256 timestamp;
        ISpeedTrack.TxType txType;
        uint256 poolIndex;
        uint256 level;
    }
    
    function getUserTxRecords(address _user) external view returns (TxRecord[] memory) {
        uint256 count = speedTrack.getUserTxRecordCount(_user);
        TxRecord[] memory records = new TxRecord[](count);
        for (uint256 i = 0; i < count; i++) {
            (records[i].amount, records[i].timestamp, records[i].txType, records[i].poolIndex, records[i].level) = 
                speedTrack.getUserTxRecordAt(_user, i);
        }
        return records;
    }
    
    function getUserTxRecordsPaginated(address _user, uint256 _offset, uint256 _limit) external view returns (TxRecord[] memory) {
        uint256 count = speedTrack.getUserTxRecordCount(_user);
        if (_offset >= count) return new TxRecord[](0);
        
        uint256 end = _offset + _limit;
        if (end > count) end = count;
        uint256 length = end - _offset;
        
        TxRecord[] memory records = new TxRecord[](length);
        for (uint256 i = 0; i < length; i++) {
            (records[i].amount, records[i].timestamp, records[i].txType, records[i].poolIndex, records[i].level) = 
                speedTrack.getUserTxRecordAt(_user, _offset + i);
        }
        return records;
    }
    
    // ============ INVESTMENT VIEWS ============
    
    function getActiveInvestment(address _user) external view returns (uint256) {
        (,, uint256 activationLevel,,,
         uint256 investedAmount, uint256 capitalReturned,,,,,) = speedTrack.getUser(_user);
        if (activationLevel == 0) return 0;
        if (capitalReturned >= investedAmount) return 0;
        return investedAmount - capitalReturned;
    }
    
    function getMaxInvestableAmount(address _user, uint256 _poolIndex) external view returns (uint256) {
        uint256 totalPools = speedTrack.getTotalPools();
        if (_poolIndex >= totalPools) return 0;
        
        (,, uint256 activationLevel,,,,,,,,bool isActivated, bool profileCompleted) = speedTrack.getUser(_user);
        if (!isActivated || !profileCompleted || activationLevel == 0) return 0;
        
        (uint256 poolSize, uint256 poolFilled,,,,) = speedTrack.getPoolInfo(_poolIndex);
        
        if (poolFilled >= poolSize) return 0;
        uint256 availableAmount = poolSize - poolFilled;
        
        uint256 maxInvest = speedTrack.maxInvestments(activationLevel - 1) * speedTrack.DECIMALS();
        uint256 userCurrentInPool = speedTrack.userPoolInvestment(_user, _poolIndex);
        if (userCurrentInPool >= maxInvest) return 0;
        uint256 levelLimit = maxInvest - userCurrentInPool;
        if (availableAmount > levelLimit) availableAmount = levelLimit;
        
        uint256 maxPoolShare = (poolSize * 2000) / 10000;
        if (userCurrentInPool >= maxPoolShare) return 0;
        uint256 shareLimit = maxPoolShare - userCurrentInPool;
        if (availableAmount > shareLimit) availableAmount = shareLimit;
        
        return availableAmount;
    }
    
    function getPendingRefund(address _user, uint256 _poolIndex) external view returns (uint256) {
        return speedTrack.getPoolInvestment(_poolIndex, _user);
    }
    
    // ============ BONUS POOL VIEWS ============
    
    function getBonusPoolInfo() external view returns (
        uint256 balance,
        uint256 eligibleUserCount,
        uint256 totalEligibleAmount
    ) {
        balance = speedTrack.bonusPoolBalance();
        eligibleUserCount = speedTrack.getBonusEligibleCount();
        
        for (uint256 i = 0; i < eligibleUserCount; i++) {
            address user = speedTrack.getBonusEligibleUserAt(i);
            totalEligibleAmount += speedTrack.bonusEligibleAmount(user);
        }
    }
    
    function getBonusEligibleUsers() external view returns (
        address[] memory users_,
        uint256[] memory amounts
    ) {
        uint256 count = speedTrack.getBonusEligibleCount();
        users_ = new address[](count);
        amounts = new uint256[](count);
        
        for (uint256 i = 0; i < count; i++) {
            users_[i] = speedTrack.getBonusEligibleUserAt(i);
            amounts[i] = speedTrack.bonusEligibleAmount(users_[i]);
        }
    }
    
    function getUserPendingBonusEntries(address _user) external view returns (
        uint256[] memory investmentAmounts,
        uint256[] memory deadlines,
        bool[] memory fulfilled
    ) {
        uint256 count = speedTrack.getUserPendingBonusCount(_user);
        investmentAmounts = new uint256[](count);
        deadlines = new uint256[](count);
        fulfilled = new bool[](count);
        
        for (uint256 i = 0; i < count; i++) {
            uint256 entryIndex = speedTrack.getUserPendingBonusIndexAt(_user, i);
            (, investmentAmounts[i], deadlines[i], fulfilled[i]) = speedTrack.pendingBonusEntries(entryIndex);
        }
    }
    
    // ============ POOL INFO VIEWS ============
    
    function getGlobalPoolNumberByIndex(uint256 _poolIndex) external view returns (uint256) {
        return speedTrack.globalPoolNumber(_poolIndex);
    }
    
    function getTotalPools() external view returns (uint256) {
        return speedTrack.getTotalPools();
    }
    
    // ============ VIRTUAL BALANCE VIEWS ============
    
    function getVirtualBalance(address _user) external view returns (uint256) {
        return speedTrack.getVirtualBalance(_user);
    }
    
    function calculateWithdrawal(uint256 _amount) external pure returns (uint256 fee, uint256 netAmount) {
        fee = (_amount * 1000) / 10000; // 10% fee
        netAmount = _amount - fee;
    }
}
