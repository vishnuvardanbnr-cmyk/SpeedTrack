// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface ISTToken {
    function addLiquidityAndMint(address to, uint256 usdtAmount) external;
}

error AlreadyRegistered();
error InvalidReferralCode();
error CannotReferSelf();
error ReferrerNotActivated();
error OwnerCannotRegister();
error NotRegistered();
error AlreadyActivated();
error InvalidLevel();
error NotActivated();
error ProfileAlreadyCompleted();
error NameEmailRequired();
error InvalidPool();
error AmountZero();
error ActivateAndCompleteProfile();
error ExceedsMaxInvestment();
error NotInTeam();
error NoPersonalPool();
error WrongPool();
error NotEligibleForGlobal();
error MustInvestInCurrentGlobal();
error LengthMismatch();
error CapitalAlreadyReturned();
error NoROI();
error ZeroAddress();
error PrevPoolInvalid();
error CodeAlreadyAssigned();

contract SpeedTrack is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public usdtToken;
    ISTToken public stToken;

    uint256[] public activationFees;
    uint256[] public maxInvestments;

    uint256 public constant DECIMALS = 1e18;
    uint256 public constant INITIAL_POOL_SIZE = 10 * DECIMALS;
    uint256 public constant INITIAL_GLOBAL_POOL_SIZE = 90 * DECIMALS;
    uint256 public constant POOL_MULTIPLIER = 3;
    uint256 public constant PERSONAL_POOLS_LIMIT = 2;

    address public reserveWallet;
    address public rewardWallet;

    enum ReferralType { None, Admin, Leader }

    struct User {
        string name; 
        string email;
        string countryCode;
        string mobileNumber;
        uint256 activationLevel;
        address referrer;
        ReferralType referrerType;
        bool isRootLeader;
        uint256 investedAmount;
        uint256 capitalReturned;
        uint256 virtualROIBalance;
        uint256 totalROIDistributed;
        uint256 roiDeductionApplied;
        uint256 lastROIDistributed;
        uint256 rewardPoints;
        uint256 currentPersonalPoolIdx;
        bool eligibleForGlobal;
        bool isActivated;
        bool profileCompleted;
    }

    struct Pool {
        uint256 size;
        uint256 currentFilled;
        address[] investors;
        mapping(address => uint256) investments;
        bool isGlobal;
        address owner;
        uint256 unpaidCapital;
        address[] refundQueue;
        mapping(address => uint256) refundIndex;
        mapping(address => bool) refundPresent;
    }

    enum TxType { Investment, Refund, LevelIncome, ROIClaim, Activation }
    
    struct TxRecord {
        uint256 amount;
        uint256 timestamp;
        TxType txType;
        uint256 poolIndex;
        uint256 level;
    }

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
        uint256 globalPoolNumber;  // User-facing: Global Pool 1, 2, 3...
        uint256 globalPoolSize;
        uint256 globalPoolFilled;
        address assignedRootLeader;
        uint256 assignedPoolIndex;
        uint256 assignedPoolSize;
        uint256 assignedPoolFilled;
    }

    mapping(address => address[]) public directReferrals;
    mapping(address => uint256[12]) public levelTeamCount;
    mapping(address => uint256) public totalTeamSize;
    mapping(address => uint256[12]) public levelIncome;
    mapping(address => uint256) public totalLevelIncomeEarned;
    
    mapping(address => TxRecord[]) public userTxRecords;
    mapping(address => User) internal users;
    Pool[] public pools;
    mapping(address => uint256[]) public rootLeaderPools;
    uint256 public currentGlobalPoolIndex;
    
    mapping(address => uint256) public rootLeaderLastRefundablePool;
    mapping(uint256 => address) public poolToRootLeader;
    
    // Global pool tracking - separate numbering for user display
    uint256 public currentGlobalPoolNumber;  // User-facing: Global Pool 1, 2, 3...
    mapping(uint256 => uint256) public globalPoolNumber;  // poolIndex => globalNumber (1-indexed)
    mapping(uint256 => uint256) public previousGlobalPoolIndex;  // poolIndex => previous global pool index
    uint256 public constant NO_POOL = type(uint256).max;  // Sentinel for "no pool assigned"
    
    // Track whether root leader's personal pool has been bridged (paid from first global investment)
    mapping(address => bool) public rootLeaderPersonalPoolBridged;

    string public constant ADMIN_REFERRAL_CODE = "ADMIN2025";

    // Root leader codes (original - kept for backwards compatibility)
    mapping(string => address) public referralCodeToLeader;
    mapping(address => string) public leaderToReferralCode;
    
    // NEW: All user codes (includes both root leaders and regular users)
    mapping(string => address) public referralCodeToUser;
    mapping(address => string) public userToReferralCode;
    
    uint256 private _randomNonce;  // For random number generation
    mapping(uint256 => bool) public usedReferralCodes;  // Track used codes to prevent duplicates
    mapping(address => uint256) public rootLeaderPoolCount;
    
    // Per-pool investment tracking (user => poolIndex => amount invested in that pool)
    mapping(address => mapping(uint256 => uint256)) public userPoolInvestment;

    event SponsorRegistered(address indexed user, address indexed referrer, ReferralType refType, string referralCode);
    event Activated(address indexed user, uint256 level);
    event ProfileCompleted(address indexed user);
    event InvestmentMade(address indexed user, uint256 indexed poolIndex, uint256 amount);
    event PoolFilled(uint256 indexed poolIndex, uint256 size);
    event CapitalReturned(address indexed investor, uint256 indexed fromPool, uint256 amount, uint256 roiDeducted);
    event LevelIncomeDistributed(address indexed recipient, uint256 amount, uint256 level);
    event ROIVirtualAdded(address indexed user, uint256 amount, uint256 day);
    event ROIClaimed(address indexed user, uint256 amount, uint256 timestamp);
    event RewardPointsAdded(address indexed user, uint256 points);
    event STTokensDistributed(address indexed recipient, uint256 usdtAmount);
    event PoolOpened(uint256 indexed poolIndex, uint256 size, bool isGlobal, address owner);
    event RootLeaderGlobalEligible(address indexed rootLeader, uint256 currentGlobalPool);
    event ReferralCodeGenerated(address indexed user, string code, bool isRootLeader);
    event BonusPoolContribution(uint256 amount, uint256 newBalance);
    event BonusEligibilityPending(address indexed user, uint256 investmentAmount, uint256 deadline);
    event BonusEligibilityConfirmed(address indexed user, uint256 eligibleAmount);
    event BonusPoolDistributed(uint256 totalDistributed, uint256 eligibleCount);
    event BonusReceived(address indexed user, uint256 amount);

    // ============ BONUS POOL STRUCTURES ============
    struct PendingBonusEntry {
        address investor;
        uint256 investmentAmount;
        uint256 deadline;           // timestamp when eligibility expires
        bool fulfilled;             // true if direct team investment matched
    }
    
    // Bonus Pool State
    uint256 public bonusPoolBalance;                              // Total USDT in bonus pool
    PendingBonusEntry[] public pendingBonusEntries;              // All pending entries waiting for team investment
    mapping(address => uint256[]) public userPendingBonusIndices; // User's pending entry indices
    
    // Eligible users ready for distribution
    address[] public bonusEligibleUsers;                          // List of eligible users
    mapping(address => uint256) public bonusEligibleAmount;       // User => total eligible amount
    mapping(address => bool) public isInBonusEligibleList;        // Quick lookup

    uint256 public constant LEVEL_INCOME_PCT = 1600;   // Updated to 16%
    uint256 public constant REWARD_PCT = 500;
    uint256 public constant CAPITAL_RETURN_PCT = 3333;
    uint256 public constant ST_LIQUIDITY_PCT = 1667;
    uint256 public constant RESERVE_PCT = 2500;       // Updated to 25%
    uint256 public constant BONUS_POOL_PCT = 400;    // New 4% Bonus Pool
    uint256 public constant DAILY_ROI_PCT = 30;
    uint256 public constant BONUS_ELIGIBILITY_WINDOW = 24 hours;

    uint256[] public levelPercents;

    constructor(
        address _usdt,
        address _stToken,
        address _reserveWallet,
        address _rewardWallet
    ) Ownable(msg.sender) {
        if (_usdt == address(0) || _stToken == address(0)) revert ZeroAddress();

        usdtToken = IERC20(_usdt);
        stToken = ISTToken(_stToken);
        reserveWallet = _reserveWallet;
        rewardWallet = _rewardWallet;

        activationFees = [10, 20, 30, 50, 100];
        maxInvestments = [500, 1000, 2000, 5000, 10000];
        // Level percentages (of the 16% level income):
        // L1: 7%, L2: 3%, L3: 1%, L4: 1%, L5-12: 0.5% each
        // Stored as basis points of 16%: 7/16=4375, 3/16=1875, 1/16=625, 0.5/16=312.5 (use 313)
        levelPercents = [4375, 1875, 625, 625, 313, 313, 313, 313, 313, 313, 313, 312];
        _randomNonce = 1;

        users[msg.sender] = User({
            name: "Admin",
            email: "",
            countryCode: "",
            mobileNumber: "",
            activationLevel: 5,
            referrer: address(0),
            referrerType: ReferralType.Admin,
            isRootLeader: true,
            investedAmount: 0,
            capitalReturned: 0,
            virtualROIBalance: 0,
            totalROIDistributed: 0,
            roiDeductionApplied: 0,
            lastROIDistributed: 0,
            rewardPoints: 0,
            currentPersonalPoolIdx: 0,
            eligibleForGlobal: true,
            isActivated: true,
            profileCompleted: true
        });
        emit Activated(msg.sender, 5);

        // Initialize owner's refundable pool tracker with sentinel
        rootLeaderLastRefundablePool[msg.sender] = NO_POOL;

        pools.push();
        Pool storage p0 = pools[0];
        p0.size = INITIAL_GLOBAL_POOL_SIZE;
        p0.isGlobal = true;
        p0.owner = address(0);
        currentGlobalPoolIndex = 0;
        
        // Initialize global pool numbering
        currentGlobalPoolNumber = 1;
        globalPoolNumber[0] = 1;  // Pool index 0 is Global Pool #1
        previousGlobalPoolIndex[0] = NO_POOL;  // First global pool has no previous
        
        emit PoolOpened(0, p0.size, true, address(0));
    }

    function register(string memory _referralCode, string memory _name, string memory _email) external {
        if (users[msg.sender].referrer != address(0) || users[msg.sender].isRootLeader) revert AlreadyRegistered();
        if (bytes(_referralCode).length == 0) revert InvalidReferralCode();

        string memory upperCode = _toUpper(_referralCode);
        bool isAdminReferral = keccak256(bytes(upperCode)) == keccak256(bytes(ADMIN_REFERRAL_CODE));

        if (isAdminReferral) {
            if (msg.sender == owner()) revert OwnerCannotRegister();

            users[msg.sender] = User({
                name: _name,
                email: _email,
                countryCode: "",
                mobileNumber: "",
                activationLevel: 0,
                referrer: owner(),
                referrerType: ReferralType.Admin,
                isRootLeader: true,
                investedAmount: 0,
                capitalReturned: 0,
                virtualROIBalance: 0,
                totalROIDistributed: 0,
                roiDeductionApplied: 0,
                lastROIDistributed: 0,
                rewardPoints: 0,
                currentPersonalPoolIdx: 0,
                eligibleForGlobal: false,
                isActivated: false,
                profileCompleted: bytes(_name).length > 0 && bytes(_email).length > 0
            });

            directReferrals[owner()].push(msg.sender);
            _updateLevelCounts(owner());

            // Initialize root leader's refundable pool tracker with sentinel
            rootLeaderLastRefundablePool[msg.sender] = NO_POOL;

            _generateReferralCode(msg.sender, true);
            emit SponsorRegistered(msg.sender, owner(), ReferralType.Admin, _referralCode);
            _createPersonalPool(msg.sender);
        } else {
            // UPDATED: Check both leader codes AND user codes
            address referrer = _resolveReferralCode(upperCode);
            if (referrer == address(0)) revert InvalidReferralCode();
            if (referrer == msg.sender) revert CannotReferSelf();
            if (!users[referrer].isActivated) revert ReferrerNotActivated();

            users[msg.sender] = User({
                name: _name,
                email: _email,
                countryCode: "",
                mobileNumber: "",
                activationLevel: 0,
                referrer: referrer,
                referrerType: ReferralType.Leader,
                isRootLeader: false,
                investedAmount: 0,
                capitalReturned: 0,
                virtualROIBalance: 0,
                totalROIDistributed: 0,
                roiDeductionApplied: 0,
                lastROIDistributed: 0,
                rewardPoints: 0,
                currentPersonalPoolIdx: 0,
                eligibleForGlobal: false,
                isActivated: false,
                profileCompleted: bytes(_name).length > 0 && bytes(_email).length > 0
            });

            directReferrals[referrer].push(msg.sender);
            _updateLevelCounts(referrer);

            // NEW: Generate referral code for regular user too!
            _generateReferralCode(msg.sender, false);
            
            emit SponsorRegistered(msg.sender, referrer, ReferralType.Leader, _referralCode);
        }
    }

    // NEW: Resolve referral code from both leader and user mappings
    function _resolveReferralCode(string memory _code) internal view returns (address) {
        address leader = referralCodeToLeader[_code];
        if (leader != address(0)) {
            return leader;
        }
        return referralCodeToUser[_code];
    }

    // UPDATED: Generate referral code with random 6-9 digit number
    function _generateReferralCode(address _user, bool _isRootLeader) internal {
        uint256 randomCode = _generateUniqueRandomCode();
        string memory code = string(abi.encodePacked("ST", _uint2str(randomCode)));
        
        referralCodeToUser[code] = _user;
        userToReferralCode[_user] = code;
        
        if (_isRootLeader) {
            referralCodeToLeader[code] = _user;
            leaderToReferralCode[_user] = code;
        }
        
        emit ReferralCodeGenerated(_user, code, _isRootLeader);
    }
    
    // Generate unique random 6-9 digit number
    function _generateUniqueRandomCode() internal returns (uint256) {
        uint256 randomCode;
        uint256 attempts = 0;
        uint256 maxAttempts = 100;  // Prevent infinite loop
        
        do {
            // Generate pseudo-random number using multiple sources of entropy
            randomCode = uint256(keccak256(abi.encodePacked(
                block.timestamp,
                block.prevrandao,
                msg.sender,
                _randomNonce,
                blockhash(block.number - 1)
            )));
            
            // Ensure 6-9 digits (100000 to 999999999)
            // First get a number in range 0-899999999, then add 100000
            randomCode = (randomCode % 899900000) + 100000;
            
            _randomNonce++;
            attempts++;
        } while (usedReferralCodes[randomCode] && attempts < maxAttempts);
        
        // Mark as used
        usedReferralCodes[randomCode] = true;
        
        return randomCode;
    }

    // NEW: Get referral code for ANY user
    function getUserReferralCode(address _user) external view returns (string memory) {
        return userToReferralCode[_user];
    }

    function getReferralCode(address _leader) external view returns (string memory) {
        if (bytes(userToReferralCode[_leader]).length > 0) {
            return userToReferralCode[_leader];
        }
        return leaderToReferralCode[_leader];
    }

    // NEW: Get address from any referral code
    function getAddressFromReferralCode(string memory _code) external view returns (address) {
        string memory upperCode = _toUpper(_code);
        return _resolveReferralCode(upperCode);
    }

    function _updateLevelCounts(address _directReferrer) internal {
        address upline = _directReferrer;
        for (uint256 lvl = 0; lvl < 12 && upline != address(0); lvl++) {
            levelTeamCount[upline][lvl] += 1;
            totalTeamSize[upline] += 1;
            upline = users[upline].referrer;
        }
    }

    function getDirectReferralCount(address _user) external view returns (uint256) {
        return directReferrals[_user].length;
    }
    
    function getDirectReferrals(address _user) external view returns (address[] memory) {
        return directReferrals[_user];
    }
    
    function getLevelCounts(address _user) external view returns (uint256[12] memory) {
        return levelTeamCount[_user];
    }
    
    function getTotalTeamSize(address _user) external view returns (uint256) {
        return totalTeamSize[_user];
    }
    
    function getLevelIncomes(address _user) external view returns (uint256[12] memory) {
        return levelIncome[_user];
    }
    
    function getTotalLevelIncome(address _user) external view returns (uint256) {
        return totalLevelIncomeEarned[_user];
    }

    function _uint2str(uint256 _i) internal pure returns (string memory) {
        if (_i == 0) return "0";
        uint256 j = _i;
        uint256 length;
        while (j != 0) {
            length++;
            j /= 10;
        }
        bytes memory bstr = new bytes(length);
        uint256 k = length;
        while (_i != 0) {
            k = k - 1;
            uint8 temp = (48 + uint8(_i - _i / 10 * 10));
            bytes1 b1 = bytes1(temp);
            bstr[k] = b1;
            _i /= 10;
        }
        return string(bstr);
    }

    function _toUpper(string memory str) internal pure returns (string memory) {
        bytes memory bStr = bytes(str);
        bytes memory bUpper = new bytes(bStr.length);
        for (uint i = 0; i < bStr.length; i++) {
            if ((uint8(bStr[i]) >= 97) && (uint8(bStr[i]) <= 122)) {
                bUpper[i] = bytes1(uint8(bStr[i]) - 32);
            } else {
                bUpper[i] = bStr[i];
            }
        }
        return string(bUpper);
    }

    function getUserBaseInfo(address _user) external view returns (UserBaseInfo memory info) {
        User storage user = users[_user];
        
        info.isRegistered = user.referrer != address(0) || user.isRootLeader || _user == owner();
        info.isActivated = user.isActivated;
        info.activationLevel = user.activationLevel;
        
        if (user.activationLevel > 0 && user.activationLevel <= 5) {
            info.activationAmount = activationFees[user.activationLevel - 1] * DECIMALS;
        }
        
        info.referrer = user.referrer;
        info.referrerType = uint256(user.referrerType);
        info.isRootLeader = user.isRootLeader;
        
        return info;
    }

    function getUserCurrentPoolInfo(address _user) external view returns (UserPoolInfo memory info) {
        User storage user = users[_user];
        info.isRootLeader = user.isRootLeader;
        info.eligibleForGlobal = user.eligibleForGlobal;
        
        Pool storage globalPool = pools[currentGlobalPoolIndex];
        info.globalPoolIndex = currentGlobalPoolIndex;
        info.globalPoolNumber = currentGlobalPoolNumber;  // User-facing global pool number
        info.globalPoolSize = globalPool.size;
        info.globalPoolFilled = globalPool.currentFilled;
        
        if (user.isRootLeader) {
            uint256 personalPoolCount = rootLeaderPools[_user].length;
            info.hasPersonalPool = personalPoolCount > 0;
            info.personalPoolCount = personalPoolCount;
            if (personalPoolCount > 0) {
                uint256 idx = rootLeaderPools[_user][personalPoolCount - 1];
                info.personalPoolIndex = idx;
                info.personalPoolSize = pools[idx].size;
                info.personalPoolFilled = pools[idx].currentFilled;
            }
            info.showGlobalPool = user.eligibleForGlobal;
        } else {
            address rootLeader = findRootLeader(_user);
            info.assignedRootLeader = rootLeader;
            if (rootLeader != address(0)) {
                if (users[rootLeader].eligibleForGlobal) {
                    info.showGlobalPool = true;
                    info.assignedPoolIndex = currentGlobalPoolIndex;
                    info.assignedPoolSize = globalPool.size;
                    info.assignedPoolFilled = globalPool.currentFilled;
                } else {
                    uint256 cnt = rootLeaderPools[rootLeader].length;
                    if (cnt > 0) {
                        uint256 idx = rootLeaderPools[rootLeader][cnt - 1];
                        info.assignedPoolIndex = idx;
                        info.assignedPoolSize = pools[idx].size;
                        info.assignedPoolFilled = pools[idx].currentFilled;
                    }
                }
            }
        }
        return info;
    }

    function findRootLeader(address _user) public view returns (address) {
        address current = _user;
        uint256 maxDepth = 100;
        
        for (uint256 i = 0; i < maxDepth; i++) {
            if (users[current].isRootLeader) {
                return current;
            }
            
            address referrer = users[current].referrer;
            if (referrer == address(0)) {
                return address(0);
            }
            current = referrer;
        }
        
        return address(0);
    }

    function activate(uint256 _levelIndex) external nonReentrant {
        User storage user = users[msg.sender];
        if (user.referrer == address(0) && !user.isRootLeader) revert NotRegistered();
        if (user.isActivated) revert AlreadyActivated();
        if (_levelIndex >= activationFees.length) revert InvalidLevel();

        uint256 fee = activationFees[_levelIndex] * DECIMALS;
        usdtToken.safeTransferFrom(msg.sender, reserveWallet, fee);

        user.activationLevel = _levelIndex + 1;
        user.isActivated = true;
        
        _addTxRecord(msg.sender, fee, TxType.Activation, 0, _levelIndex + 1);

        emit Activated(msg.sender, _levelIndex + 1);
    }

    function completeProfile(
        string memory _name,
        string memory _email,
        string memory _countryCode,
        string memory _mobileNumber
    ) external nonReentrant {
        User storage user = users[msg.sender];
        if (!user.isActivated) revert NotActivated();
        if (user.profileCompleted) revert ProfileAlreadyCompleted();
        if (bytes(_name).length == 0 || bytes(_email).length == 0) revert NameEmailRequired();

        user.name = _name;
        user.email = _email;
        user.countryCode = _countryCode;
        user.mobileNumber = _mobileNumber;
        user.profileCompleted = true;

        emit ProfileCompleted(msg.sender);
    }

    function invest(uint256 _poolIndex, uint256 _amount) external nonReentrant {
        // Calculate actual investable amount (capped to available limits)
        uint256 actualAmount = _calculateInvestableAmount(_poolIndex, _amount);
        if (actualAmount == 0) revert AmountZero();
        
        _validateInvestmentAccess(_poolIndex);
        _processInvestment(_poolIndex, actualAmount);
    }
    
    function _calculateInvestableAmount(uint256 _poolIndex, uint256 _amount) internal view returns (uint256) {
        if (_poolIndex >= pools.length) revert InvalidPool();
        if (_amount == 0) return 0;
        if (!users[msg.sender].isActivated || !users[msg.sender].profileCompleted) revert ActivateAndCompleteProfile();
        if (users[msg.sender].activationLevel == 0) revert NotActivated();
        
        Pool storage pool = pools[_poolIndex];
        uint256 availableAmount = _amount;
        
        // Cap 1: Available space in pool
        if (pool.currentFilled < pool.size) {
            uint256 poolSpace = pool.size - pool.currentFilled;
            if (availableAmount > poolSpace) availableAmount = poolSpace;
        } else {
            return 0; // Pool is full
        }
        
        // Cap 2: Per-pool investment limit based on activation level
        uint256 maxInvest = maxInvestments[users[msg.sender].activationLevel - 1] * DECIMALS;
        uint256 userCurrentInPool = userPoolInvestment[msg.sender][_poolIndex];
        if (userCurrentInPool >= maxInvest) return 0;
        uint256 levelLimit = maxInvest - userCurrentInPool;
        if (availableAmount > levelLimit) availableAmount = levelLimit;
        
        // Cap 3: 20% pool share limit
        uint256 maxPoolShare = (pool.size * 2000) / 10000;
        if (userCurrentInPool >= maxPoolShare) return 0;
        uint256 shareLimit = maxPoolShare - userCurrentInPool;
        if (availableAmount > shareLimit) availableAmount = shareLimit;
        
        return availableAmount;
    }
    
    function _validateInvestmentAccess(uint256 _poolIndex) internal view {
        Pool storage pool = pools[_poolIndex];
        if (!pool.isGlobal) {
            if (!isDownlineOrSelf(pool.owner, msg.sender)) revert NotInTeam();
            if (users[msg.sender].isRootLeader && pool.owner == msg.sender) {
                if (users[msg.sender].currentPersonalPoolIdx >= rootLeaderPools[msg.sender].length) revert NoPersonalPool();
                if (_poolIndex != rootLeaderPools[msg.sender][users[msg.sender].currentPersonalPoolIdx]) revert WrongPool();
            }
        } else {
            if (!isEligibleForGlobal(msg.sender)) revert NotEligibleForGlobal();
            if (_poolIndex != currentGlobalPoolIndex) revert MustInvestInCurrentGlobal();
        }
    }
    
    function _processInvestment(uint256 _poolIndex, uint256 _amount) internal {
        usdtToken.safeTransferFrom(msg.sender, address(this), _amount);
        _distributeInvestmentPortions(_poolIndex, _amount);
        _updateInvestmentState(_poolIndex, _amount);
    }
    
    function _distributeInvestmentPortions(uint256 _poolIndex, uint256 _amount) internal {
        _distributeLevelIncomeInstant(msg.sender, (_amount * LEVEL_INCOME_PCT) / 10000);
        
        {
            uint256 rewardAmt = (_amount * REWARD_PCT) / 10000;
            if (rewardAmt > 0) {
                usdtToken.safeTransfer(rewardWallet, rewardAmt);
                users[msg.sender].rewardPoints += rewardAmt / DECIMALS;
                emit RewardPointsAdded(msg.sender, rewardAmt / DECIMALS);
            }
        }
        
        {
            uint256 reserveAmt = (_amount * RESERVE_PCT) / 10000;
            if (reserveAmt > 0) usdtToken.safeTransfer(reserveWallet, reserveAmt);
        }
        
        // Bonus Pool contribution (4%) - stays in contract
        {
            uint256 bonusAmt = (_amount * BONUS_POOL_PCT) / 10000;
            if (bonusAmt > 0) {
                bonusPoolBalance += bonusAmt;
                emit BonusPoolContribution(bonusAmt, bonusPoolBalance);
            }
        }
        
        uint256 targetPool = NO_POOL;
        bool hasTarget = false;
        
        if (pools[_poolIndex].isGlobal) {
            address investorRootLeader = findRootLeader(msg.sender);
            
            // Step 1: Check if this root leader's personal pool needs bridging (FIRST global investment for this lineage)
            // Each root leader gets their personal pool bridged exactly once when their team first enters global pools
            if (investorRootLeader != address(0) && !rootLeaderPersonalPoolBridged[investorRootLeader]) {
                uint256 personalPool = rootLeaderLastRefundablePool[investorRootLeader];
                if (personalPool != NO_POOL && !pools[personalPool].isGlobal && pools[personalPool].unpaidCapital > 0) {
                    targetPool = personalPool;
                    hasTarget = true;
                    // Mark this root leader as bridged - subsequent global investments will use global chain
                    rootLeaderPersonalPoolBridged[investorRootLeader] = true;
                }
            }
            
            // Step 2: If no bridge needed, use the global pool chain
            // Global Pool N rewards go to Global Pool N-1
            if (!hasTarget) {
                uint256 prevGlobalPool = previousGlobalPoolIndex[_poolIndex];
                while (prevGlobalPool != NO_POOL) {
                    if (pools[prevGlobalPool].unpaidCapital > 0) {
                        targetPool = prevGlobalPool;
                        hasTarget = true;
                        break;
                    }
                    prevGlobalPool = previousGlobalPoolIndex[prevGlobalPool];
                }
            }
        } else {
            // Personal pool: check root leader's last refundable pool
            address rootLeader = poolToRootLeader[_poolIndex];
            if (rootLeader != address(0)) {
                uint256 rootLeaderPool = rootLeaderLastRefundablePool[rootLeader];
                if (rootLeaderPool != NO_POOL && rootLeaderPool < _poolIndex && pools[rootLeaderPool].unpaidCapital > 0) {
                    targetPool = rootLeaderPool;
                    hasTarget = true;
                }
            }
            // Fallback: previous pool in array if it's the same root leader's pool
            if (!hasTarget && _poolIndex > 0) {
                uint256 prevIdx = _poolIndex - 1;
                if (!pools[prevIdx].isGlobal && poolToRootLeader[prevIdx] == poolToRootLeader[_poolIndex] && pools[prevIdx].unpaidCapital > 0) {
                    targetPool = prevIdx;
                    hasTarget = true;
                }
            }
        }
        
        uint256 stAmt = (_amount * ST_LIQUIDITY_PCT) / 10000;
        if (stAmt > 0 && hasTarget) {
            _distributeSTToPreviousPool(targetPool, stAmt);
        }
        
        uint256 capitalReturn = (_amount * CAPITAL_RETURN_PCT) / 10000;
        if (capitalReturn > 0 && hasTarget) {
            _distributeFCFSReturn(targetPool, capitalReturn);
        }
    }
    
    function _updateInvestmentState(uint256 _poolIndex, uint256 _amount) internal {
        Pool storage pool = pools[_poolIndex];
        
        if (pool.investments[msg.sender] == 0) {
            pool.investors.push(msg.sender);
        }
        pool.investments[msg.sender] += _amount;
        pool.currentFilled += _amount;
        
        users[msg.sender].investedAmount += _amount;
        userPoolInvestment[msg.sender][_poolIndex] += _amount;  // Track per-pool investment for limit
        if (users[msg.sender].lastROIDistributed == 0) {
            users[msg.sender].lastROIDistributed = block.timestamp / 1 days;
        }
        
        _addTxRecord(msg.sender, _amount, TxType.Investment, _poolIndex, 0);
        emit InvestmentMade(msg.sender, _poolIndex, _amount);
        
        // Bonus Pool Logic: Create pending entry for this investor
        _createPendingBonusEntry(msg.sender, _amount);
        
        // Bonus Pool Logic: Check if this investment fulfills any pending entries from referrer
        _checkAndFulfillBonusEligibility(msg.sender, _amount);
        
        if (pool.currentFilled >= pool.size) {
            _processPoolFilled(_poolIndex);
        }
    }
    
    // ============ BONUS POOL FUNCTIONS ============
    
    function _createPendingBonusEntry(address _investor, uint256 _amount) internal {
        uint256 deadline = block.timestamp + BONUS_ELIGIBILITY_WINDOW;
        
        PendingBonusEntry memory entry = PendingBonusEntry({
            investor: _investor,
            investmentAmount: _amount,
            deadline: deadline,
            fulfilled: false
        });
        
        pendingBonusEntries.push(entry);
        userPendingBonusIndices[_investor].push(pendingBonusEntries.length - 1);
        
        emit BonusEligibilityPending(_investor, _amount, deadline);
    }
    
    function _checkAndFulfillBonusEligibility(address _investor, uint256 _investmentAmount) internal {
        // Get the referrer of this investor (their sponsor)
        address referrer = users[_investor].referrer;
        if (referrer == address(0)) return;
        
        // Check all pending entries for the referrer
        uint256[] storage pendingIndices = userPendingBonusIndices[referrer];
        
        for (uint256 i = 0; i < pendingIndices.length; i++) {
            uint256 entryIndex = pendingIndices[i];
            PendingBonusEntry storage entry = pendingBonusEntries[entryIndex];
            
            // Skip if already fulfilled or expired
            if (entry.fulfilled || block.timestamp > entry.deadline) continue;
            
            // Check if this investment meets the requirement (>= investment amount)
            if (_investmentAmount >= entry.investmentAmount) {
                entry.fulfilled = true;
                
                // Add to eligible list with up to 100% of their investment
                uint256 eligibleReward = entry.investmentAmount;
                
                if (!isInBonusEligibleList[referrer]) {
                    bonusEligibleUsers.push(referrer);
                    isInBonusEligibleList[referrer] = true;
                }
                bonusEligibleAmount[referrer] += eligibleReward;
                
                emit BonusEligibilityConfirmed(referrer, eligibleReward);
            }
        }
    }
    
    // Admin function to distribute bonus pool equally to all eligible users
    function distributeBonusPool() external onlyOwner nonReentrant {
        uint256 eligibleCount = bonusEligibleUsers.length;
        require(eligibleCount > 0, "No eligible users");
        require(bonusPoolBalance > 0, "Bonus pool empty");
        
        // Calculate total eligible amount
        uint256 totalEligibleAmount = 0;
        for (uint256 i = 0; i < eligibleCount; i++) {
            totalEligibleAmount += bonusEligibleAmount[bonusEligibleUsers[i]];
        }
        
        // Distribute proportionally based on eligible amount, capped by pool balance
        uint256 distributionAmount = bonusPoolBalance < totalEligibleAmount ? bonusPoolBalance : totalEligibleAmount;
        uint256 distributed = 0;
        
        for (uint256 i = 0; i < eligibleCount; i++) {
            address user = bonusEligibleUsers[i];
            uint256 userEligible = bonusEligibleAmount[user];
            
            // Calculate user's share proportionally
            uint256 userShare = (userEligible * distributionAmount) / totalEligibleAmount;
            
            // Cap at 100% of their eligible amount
            if (userShare > userEligible) {
                userShare = userEligible;
            }
            
            if (userShare > 0) {
                usdtToken.safeTransfer(user, userShare);
                distributed += userShare;
                emit BonusReceived(user, userShare);
            }
            
            // Reset user's eligible amount
            bonusEligibleAmount[user] = 0;
            isInBonusEligibleList[user] = false;
        }
        
        // Update bonus pool balance
        bonusPoolBalance -= distributed;
        
        // Clear eligible users array
        delete bonusEligibleUsers;
        
        emit BonusPoolDistributed(distributed, eligibleCount);
    }
    
    // View function to get bonus pool info
    function getBonusPoolInfo() external view returns (
        uint256 balance,
        uint256 eligibleUserCount,
        uint256 totalEligibleAmount
    ) {
        balance = bonusPoolBalance;
        eligibleUserCount = bonusEligibleUsers.length;
        
        for (uint256 i = 0; i < bonusEligibleUsers.length; i++) {
            totalEligibleAmount += bonusEligibleAmount[bonusEligibleUsers[i]];
        }
    }
    
    // View function to get eligible users list with amounts
    function getBonusEligibleUsers() external view returns (
        address[] memory users_,
        uint256[] memory amounts
    ) {
        uint256 count = bonusEligibleUsers.length;
        users_ = new address[](count);
        amounts = new uint256[](count);
        
        for (uint256 i = 0; i < count; i++) {
            users_[i] = bonusEligibleUsers[i];
            amounts[i] = bonusEligibleAmount[bonusEligibleUsers[i]];
        }
    }
    
    // View function to get user's pending bonus entries
    function getUserPendingBonusEntries(address _user) external view returns (
        uint256[] memory investmentAmounts,
        uint256[] memory deadlines,
        bool[] memory fulfilled
    ) {
        uint256[] storage indices = userPendingBonusIndices[_user];
        uint256 count = indices.length;
        
        investmentAmounts = new uint256[](count);
        deadlines = new uint256[](count);
        fulfilled = new bool[](count);
        
        for (uint256 i = 0; i < count; i++) {
            PendingBonusEntry storage entry = pendingBonusEntries[indices[i]];
            investmentAmounts[i] = entry.investmentAmount;
            deadlines[i] = entry.deadline;
            fulfilled[i] = entry.fulfilled;
        }
    }

    function distributeVirtualROI(address[] calldata _users, uint256[] calldata _amounts) external onlyOwner {
        if (_users.length != _amounts.length) revert LengthMismatch();
        uint256 today = block.timestamp / 1 days;

        for (uint256 i = 0; i < _users.length; i++) {
            User storage user = users[_users[i]];
            if (user.capitalReturned >= user.investedAmount) revert CapitalAlreadyReturned();
            user.virtualROIBalance += _amounts[i];
            user.totalROIDistributed += _amounts[i];
            user.lastROIDistributed = today;
            emit ROIVirtualAdded(_users[i], _amounts[i], today);
        }
    }

    function claimROI() external nonReentrant {
        User storage user = users[msg.sender];
        if (user.virtualROIBalance == 0) revert NoROI();
        uint256 amount = user.virtualROIBalance;
        user.virtualROIBalance = 0;
        usdtToken.safeTransfer(msg.sender, amount);
        _addTxRecord(msg.sender, amount, TxType.ROIClaim, 0, 0);
        emit ROIClaimed(msg.sender, amount, block.timestamp);
    }

    function _distributeLevelIncomeInstant(address _investor, uint256 _amount) internal {
        address upline = users[_investor].referrer;
        for (uint256 lvl = 0; lvl < levelPercents.length && upline != address(0); lvl++) {
            uint256 amt = (_amount * levelPercents[lvl]) / 10000;
            if (amt > 0) {
                usdtToken.safeTransfer(upline, amt);
                _addTxRecord(upline, amt, TxType.LevelIncome, 0, lvl + 1);
                
                levelIncome[upline][lvl] += amt;
                totalLevelIncomeEarned[upline] += amt;
                
                emit LevelIncomeDistributed(upline, amt, lvl + 1);
            }
            upline = users[upline].referrer;
        }
    }

    function _distributeFCFSReturn(uint256 _prevPoolIndex, uint256 _returnAmount) internal {
        if (_prevPoolIndex >= pools.length) revert PrevPoolInvalid();
        if (pools[_prevPoolIndex].unpaidCapital == 0 || pools[_prevPoolIndex].refundQueue.length == 0) {
            _updateRootLeaderRefundablePool(_prevPoolIndex);
            return;
        }
        
        uint256 remaining = _returnAmount;
        uint256 qIdx = 0;
        
        while (remaining > 0 && qIdx < pools[_prevPoolIndex].refundQueue.length) {
            address investor = pools[_prevPoolIndex].refundQueue[qIdx];
            uint256 owed = pools[_prevPoolIndex].investments[investor];
            User storage user = users[investor];
            uint256 stillOwed = user.investedAmount > user.capitalReturned ? 
                                user.investedAmount - user.capitalReturned : 0;
            
            if (stillOwed == 0 || owed == 0) {
                qIdx++;
                continue;
            }
            
            uint256 payable_ = stillOwed < remaining ? stillOwed : remaining;
            if (payable_ > owed) payable_ = owed;
            
            uint256 roiDeduction = 0;
            if (user.virtualROIBalance > 0) {
                uint256 deductionRate = (payable_ * 10000) / user.investedAmount;
                roiDeduction = (user.virtualROIBalance * deductionRate) / 10000;
                if (roiDeduction > user.virtualROIBalance) roiDeduction = user.virtualROIBalance;
                user.virtualROIBalance -= roiDeduction;
                user.roiDeductionApplied += roiDeduction;
            }
            
            usdtToken.safeTransfer(investor, payable_);
            user.capitalReturned += payable_;
            pools[_prevPoolIndex].investments[investor] -= payable_;
            pools[_prevPoolIndex].unpaidCapital -= payable_;
            remaining -= payable_;
            
            _addTxRecord(investor, payable_, TxType.Refund, _prevPoolIndex, 0);
            emit CapitalReturned(investor, _prevPoolIndex, payable_, roiDeduction);
            
            if (pools[_prevPoolIndex].investments[investor] == 0) {
                _removeFromRefundQueue(_prevPoolIndex, qIdx);
            } else {
                qIdx++;
            }
        }
        
        if (pools[_prevPoolIndex].unpaidCapital == 0) {
            _updateRootLeaderRefundablePool(_prevPoolIndex);
        }
    }
    
    function _updateRootLeaderRefundablePool(uint256 _exhaustedPoolIndex) internal {
        address rootLeader = poolToRootLeader[_exhaustedPoolIndex];
        if (rootLeader == address(0)) return;
        
        if (rootLeaderLastRefundablePool[rootLeader] != _exhaustedPoolIndex) return;
        
        uint256[] storage leaderPools = rootLeaderPools[rootLeader];
        for (uint256 i = leaderPools.length; i > 0; i--) {
            uint256 poolIdx = leaderPools[i - 1];
            if (poolIdx < _exhaustedPoolIndex && pools[poolIdx].unpaidCapital > 0) {
                rootLeaderLastRefundablePool[rootLeader] = poolIdx;
                return;
            }
        }
        rootLeaderLastRefundablePool[rootLeader] = NO_POOL;
    }
    
    function _removeFromRefundQueue(uint256 _poolIdx, uint256 _queueIdx) internal {
        Pool storage pool = pools[_poolIdx];
        if (_queueIdx >= pool.refundQueue.length) return;
        
        address investor = pool.refundQueue[_queueIdx];
        address lastInvestor = pool.refundQueue[pool.refundQueue.length - 1];
        
        pool.refundQueue[_queueIdx] = lastInvestor;
        pool.refundIndex[lastInvestor] = _queueIdx;
        
        pools[_poolIdx].refundQueue.pop();
        pools[_poolIdx].refundPresent[investor] = false;
    }

    function _distributeSTToPreviousPool(uint256 _prevPoolIndex, uint256 _usdtAmount) internal {
        if (_prevPoolIndex >= pools.length) revert PrevPoolInvalid();
        Pool storage prevPool = pools[_prevPoolIndex];
        address recipient = prevPool.refundQueue.length > 0 ? prevPool.refundQueue[0] : address(this);

        usdtToken.approve(address(stToken), 0);
        usdtToken.approve(address(stToken), _usdtAmount);
        stToken.addLiquidityAndMint(recipient, _usdtAmount);
        emit STTokensDistributed(recipient, _usdtAmount);
    }

    function _processPoolFilled(uint256 _poolIndex) internal {
        if (_poolIndex >= pools.length) revert InvalidPool();
        Pool storage pool = pools[_poolIndex];
        pool.unpaidCapital = pool.size;

        for (uint256 i = 0; i < pool.investors.length; i++) {
            address inv = pool.investors[i];
            if (!pool.refundPresent[inv] && pool.investments[inv] > 0) {
                pool.refundQueue.push(inv);
                pool.refundIndex[inv] = pool.refundQueue.length - 1;
                pool.refundPresent[inv] = true;
            }
        }

        emit PoolFilled(_poolIndex, pool.size);
        
        if (!pool.isGlobal && pool.unpaidCapital > 0) {
            address rootLeader = poolToRootLeader[_poolIndex];
            if (rootLeader != address(0)) {
                rootLeaderLastRefundablePool[rootLeader] = _poolIndex;
            }
        }

        if (pool.isGlobal) {
            _createNextGlobalPool();
        } else {
            address poolOwner = pool.owner;
            if (users[poolOwner].isRootLeader) {
                rootLeaderPoolCount[poolOwner]++;
                
                // FIX: Increment currentPersonalPoolIdx so Root Leader can invest in the next pool
                users[poolOwner].currentPersonalPoolIdx++;
                
                if (rootLeaderPoolCount[poolOwner] >= PERSONAL_POOLS_LIMIT && !users[poolOwner].eligibleForGlobal) {
                    users[poolOwner].eligibleForGlobal = true;
                    emit RootLeaderGlobalEligible(poolOwner, currentGlobalPoolIndex);
                } else if (rootLeaderPoolCount[poolOwner] < PERSONAL_POOLS_LIMIT) {
                    _createPersonalPool(poolOwner);
                }
            }
        }
    }

    function _createNextGlobalPool() internal {
        Pool storage prev = pools[currentGlobalPoolIndex];
        uint256 newSize = prev.size * POOL_MULTIPLIER;
        uint256 prevPoolIndex = currentGlobalPoolIndex;

        pools.push();
        uint256 newIdx = pools.length - 1;
        Pool storage newPool = pools[newIdx];
        newPool.size = newSize;
        newPool.isGlobal = true;
        newPool.owner = address(0);
        
        // Update global pool numbering
        currentGlobalPoolNumber++;
        globalPoolNumber[newIdx] = currentGlobalPoolNumber;
        previousGlobalPoolIndex[newIdx] = prevPoolIndex;  // Link to previous global pool
        
        currentGlobalPoolIndex = newIdx;

        emit PoolOpened(newIdx, newSize, true, address(0));
    }

    function _createPersonalPool(address _leader) internal {
        uint256 existingCount = rootLeaderPools[_leader].length;
        uint256 newSize = INITIAL_POOL_SIZE;
        if (existingCount > 0) {
            uint256 lastPoolIdx = rootLeaderPools[_leader][existingCount - 1];
            newSize = pools[lastPoolIdx].size * POOL_MULTIPLIER;
        }

        pools.push();
        uint256 newIdx = pools.length - 1;
        Pool storage newPool = pools[newIdx];
        newPool.size = newSize;
        newPool.isGlobal = false;
        newPool.owner = _leader;
        rootLeaderPools[_leader].push(newIdx);
        
        poolToRootLeader[newIdx] = _leader;

        emit PoolOpened(newIdx, newSize, false, _leader);
    }

    function isDownlineOrSelf(address _rootLeader, address _user) public view returns (bool) {
        if (_user == _rootLeader) return true;
        address userRootLeader = findRootLeader(_user);
        return userRootLeader == _rootLeader;
    }

    function isEligibleForGlobal(address _user) public view returns (bool) {
        if (users[_user].eligibleForGlobal) return true;
        address rootLeader = findRootLeader(_user);
        if (rootLeader != address(0) && users[rootLeader].eligibleForGlobal) return true;
        return false;
    }

    function _addTxRecord(address _user, uint256 _amount, TxType _type, uint256 _pool, uint256 _level) internal {
        userTxRecords[_user].push(TxRecord({
            amount: _amount,
            timestamp: block.timestamp,
            txType: _type,
            poolIndex: _pool,
            level: _level
        }));
    }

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
    ) {
        User storage u = users[_user];
        return (u.name, u.email, u.activationLevel, u.referrer, u.isRootLeader,
                u.investedAmount, u.capitalReturned, u.virtualROIBalance,
                u.totalROIDistributed, u.eligibleForGlobal, u.isActivated, u.profileCompleted);
    }

    function getUserProfile(address _user) external view returns (
        string memory name,
        string memory email,
        string memory countryCode,
        string memory mobileNumber
    ) {
        User storage u = users[_user];
        return (u.name, u.email, u.countryCode, u.mobileNumber);
    }

    function getActiveInvestment(address _user) external view returns (uint256) {
        User storage user = users[_user];
        if (user.capitalReturned >= user.investedAmount) return 0;
        return user.investedAmount - user.capitalReturned;
    }

    function getMaxInvestableAmount(address _user, uint256 _poolIndex) external view returns (uint256) {
        if (_poolIndex >= pools.length) return 0;
        User storage user = users[_user];
        if (!user.isActivated || !user.profileCompleted || user.activationLevel == 0) return 0;
        
        Pool storage pool = pools[_poolIndex];
        
        // Check pool space
        if (pool.currentFilled >= pool.size) return 0;
        uint256 availableAmount = pool.size - pool.currentFilled;
        
        // Check activation level limit
        uint256 maxInvest = maxInvestments[user.activationLevel - 1] * DECIMALS;
        uint256 userCurrentInPool = userPoolInvestment[_user][_poolIndex];
        if (userCurrentInPool >= maxInvest) return 0;
        uint256 levelLimit = maxInvest - userCurrentInPool;
        if (availableAmount > levelLimit) availableAmount = levelLimit;
        
        // Check 20% pool share limit
        uint256 maxPoolShare = (pool.size * 2000) / 10000;
        if (userCurrentInPool >= maxPoolShare) return 0;
        uint256 shareLimit = maxPoolShare - userCurrentInPool;
        if (availableAmount > shareLimit) availableAmount = shareLimit;
        
        return availableAmount;
    }

    function getPoolInfo(uint256 _poolIndex) external view returns (
        uint256 size,
        uint256 currentFilled,
        bool isGlobal,
        address poolOwner,
        uint256 unpaidCapital,
        uint256 queueLength
    ) {
        if (_poolIndex >= pools.length) revert InvalidPool();
        Pool storage p = pools[_poolIndex];
        return (p.size, p.currentFilled, p.isGlobal, p.owner, p.unpaidCapital, p.refundQueue.length);
    }
    
    function getGlobalPoolStatus() external view returns (
        uint256 poolIndex,
        uint256 poolNumber,
        uint256 size,
        uint256 filled,
        uint256 previousPoolIndex,
        uint256 previousPoolNumber
    ) {
        poolIndex = currentGlobalPoolIndex;
        poolNumber = currentGlobalPoolNumber;
        Pool storage p = pools[currentGlobalPoolIndex];
        size = p.size;
        filled = p.currentFilled;
        previousPoolIndex = previousGlobalPoolIndex[currentGlobalPoolIndex];
        if (previousPoolIndex != NO_POOL) {
            previousPoolNumber = globalPoolNumber[previousPoolIndex];
        }
    }
    
    function getGlobalPoolNumberByIndex(uint256 _poolIndex) external view returns (uint256) {
        return globalPoolNumber[_poolIndex];
    }

    function getPendingRefund(address _user, uint256 _poolIndex) external view returns (uint256) {
        if (_poolIndex >= pools.length) revert InvalidPool();
        return pools[_poolIndex].investments[_user];
    }

    function getUserInvestmentInfo(address _user) external view returns (
        uint256 currentPoolIndex,
        uint256 currentPoolInvestment,
        uint256 totalInvested,
        uint256 capitalReturned,
        uint256 activeInvestment
    ) {
        User storage user = users[_user];
        
        if (user.isRootLeader) {
            if (user.eligibleForGlobal) {
                currentPoolIndex = currentGlobalPoolIndex;
                currentPoolInvestment = pools[currentGlobalPoolIndex].investments[_user];
            } else {
                uint256 poolCount = rootLeaderPools[_user].length;
                if (poolCount > 0) {
                    currentPoolIndex = rootLeaderPools[_user][poolCount - 1];
                    currentPoolInvestment = pools[currentPoolIndex].investments[_user];
                }
            }
        } else {
            address rootLeader = findRootLeader(_user);
            if (rootLeader != address(0)) {
                if (users[rootLeader].eligibleForGlobal) {
                    currentPoolIndex = currentGlobalPoolIndex;
                    currentPoolInvestment = pools[currentGlobalPoolIndex].investments[_user];
                } else {
                    uint256 poolCount = rootLeaderPools[rootLeader].length;
                    if (poolCount > 0) {
                        currentPoolIndex = rootLeaderPools[rootLeader][poolCount - 1];
                        currentPoolInvestment = pools[currentPoolIndex].investments[_user];
                    }
                }
            }
        }
        
        totalInvested = user.investedAmount;
        capitalReturned = user.capitalReturned;
        activeInvestment = totalInvested > capitalReturned ? totalInvested - capitalReturned : 0;
    }

    function getUserTxRecords(address _user) external view returns (TxRecord[] memory) {
        return userTxRecords[_user];
    }

    function getTotalPools() external view returns (uint256) {
        return pools.length;
    }

    function getRootLeaderPoolCount(address _leader) external view returns (uint256) {
        return rootLeaderPools[_leader].length;
    }

    function setReserveWallet(address _new) external onlyOwner {
        reserveWallet = _new;
    }

    function setRewardWallet(address _new) external onlyOwner {
        rewardWallet = _new;
    }

    function setUsdtToken(address _new) external onlyOwner {
        if (_new == address(0)) revert ZeroAddress();
        usdtToken = IERC20(_new);
    }

    function setStToken(address _new) external onlyOwner {
        if (_new == address(0)) revert ZeroAddress();
        stToken = ISTToken(_new);
    }

    function emergencyWithdraw(IERC20 token, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        token.safeTransfer(to, amount);
    }
}
