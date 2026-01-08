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
error InsufficientVirtualBalance();
error WithdrawMinimum();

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

    enum TxType { Investment, Refund, LevelIncome, ROIClaim, Activation, Deposit, Withdraw }
    
    struct TxRecord {
        uint256 amount;
        uint256 timestamp;
        TxType txType;
        uint256 poolIndex;
        uint256 level;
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
    
    mapping(address => uint256) public virtualBalance;
    uint256 public constant WITHDRAW_FEE_PCT = 1000;
    
    uint256 public currentGlobalPoolNumber;
    mapping(uint256 => uint256) public globalPoolNumber;
    mapping(uint256 => uint256) public previousGlobalPoolIndex;
    uint256 public constant NO_POOL = type(uint256).max;
    
    mapping(address => bool) public rootLeaderPersonalPoolBridged;

    string public constant ADMIN_REFERRAL_CODE = "ADMIN2025";

    mapping(string => address) public referralCodeToLeader;
    mapping(address => string) public leaderToReferralCode;
    mapping(string => address) public referralCodeToUser;
    mapping(address => string) public userToReferralCode;
    
    uint256 private _randomNonce;
    mapping(uint256 => bool) public usedReferralCodes;
    mapping(address => uint256) public rootLeaderPoolCount;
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
    event WalletDeposit(address indexed user, uint256 amount);
    event WalletWithdraw(address indexed user, uint256 amount, uint256 fee, uint256 netAmount);
    event VirtualBalanceCredited(address indexed user, uint256 amount, string reason);

    struct PendingBonusEntry {
        address investor;
        uint256 investmentAmount;
        uint256 deadline;
        bool fulfilled;
    }
    
    uint256 public bonusPoolBalance;
    PendingBonusEntry[] public pendingBonusEntries;
    mapping(address => uint256[]) public userPendingBonusIndices;
    
    address[] public bonusEligibleUsers;
    mapping(address => uint256) public bonusEligibleAmount;
    mapping(address => bool) public isInBonusEligibleList;

    uint256 public constant LEVEL_INCOME_PCT = 1600;
    uint256 public constant REWARD_PCT = 500;
    uint256 public constant CAPITAL_RETURN_PCT = 3333;
    uint256 public constant ST_LIQUIDITY_PCT = 1667;
    uint256 public constant RESERVE_PCT = 2500;
    uint256 public constant BONUS_POOL_PCT = 400;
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

        rootLeaderLastRefundablePool[msg.sender] = NO_POOL;

        pools.push();
        Pool storage p0 = pools[0];
        p0.size = INITIAL_GLOBAL_POOL_SIZE;
        p0.isGlobal = true;
        p0.owner = address(0);
        currentGlobalPoolIndex = 0;
        
        currentGlobalPoolNumber = 1;
        globalPoolNumber[0] = 1;
        previousGlobalPoolIndex[0] = NO_POOL;
        
        emit PoolOpened(0, p0.size, true, address(0));
    }

    function register(string memory _referralCode, string memory _name, string memory _email) external {
        if (users[msg.sender].referrer != address(0) || users[msg.sender].isRootLeader) revert AlreadyRegistered();
        if (bytes(_referralCode).length == 0) revert InvalidReferralCode();

        bool isAdminReferral = keccak256(bytes(_referralCode)) == keccak256(bytes(ADMIN_REFERRAL_CODE));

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

            rootLeaderLastRefundablePool[msg.sender] = NO_POOL;

            _generateReferralCode(msg.sender, true);
            emit SponsorRegistered(msg.sender, owner(), ReferralType.Admin, _referralCode);
            _createPersonalPool(msg.sender);
        } else {
            address referrer = _resolveReferralCode(_referralCode);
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

            _generateReferralCode(msg.sender, false);
            
            emit SponsorRegistered(msg.sender, referrer, ReferralType.Leader, _referralCode);
        }
    }

    function _resolveReferralCode(string memory _code) internal view returns (address) {
        address leader = referralCodeToLeader[_code];
        if (leader != address(0)) return leader;
        return referralCodeToUser[_code];
    }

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
    
    function _generateUniqueRandomCode() internal returns (uint256) {
        uint256 randomCode;
        uint256 attempts;
        
        do {
            randomCode = uint256(keccak256(abi.encodePacked(
                block.timestamp,
                block.prevrandao,
                msg.sender,
                _randomNonce,
                blockhash(block.number - 1)
            )));
            randomCode = (randomCode % 899900000) + 100000;
            _randomNonce++;
            attempts++;
        } while (usedReferralCodes[randomCode] && attempts < 100);
        
        usedReferralCodes[randomCode] = true;
        return randomCode;
    }

    function _updateLevelCounts(address _directReferrer) internal {
        address upline = _directReferrer;
        for (uint256 lvl = 0; lvl < 12 && upline != address(0); lvl++) {
            levelTeamCount[upline][lvl] += 1;
            totalTeamSize[upline] += 1;
            upline = users[upline].referrer;
        }
    }

    function _uint2str(uint256 _i) internal pure returns (string memory) {
        if (_i == 0) return "0";
        uint256 j = _i;
        uint256 length;
        while (j != 0) { length++; j /= 10; }
        bytes memory bstr = new bytes(length);
        uint256 k = length;
        while (_i != 0) {
            k = k - 1;
            bstr[k] = bytes1(uint8(48 + _i % 10));
            _i /= 10;
        }
        return string(bstr);
    }

    function findRootLeader(address _user) public view returns (address) {
        address current = _user;
        for (uint256 i = 0; i < 100; i++) {
            if (users[current].isRootLeader) return current;
            address referrer = users[current].referrer;
            if (referrer == address(0)) return address(0);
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
        
        if (pool.currentFilled < pool.size) {
            uint256 poolSpace = pool.size - pool.currentFilled;
            if (availableAmount > poolSpace) availableAmount = poolSpace;
        } else {
            return 0;
        }
        
        uint256 maxInvest = maxInvestments[users[msg.sender].activationLevel - 1] * DECIMALS;
        uint256 userCurrentInPool = userPoolInvestment[msg.sender][_poolIndex];
        if (userCurrentInPool >= maxInvest) return 0;
        uint256 levelLimit = maxInvest - userCurrentInPool;
        if (availableAmount > levelLimit) availableAmount = levelLimit;
        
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
        if (virtualBalance[msg.sender] < _amount) revert InsufficientVirtualBalance();
        virtualBalance[msg.sender] -= _amount;
        
        _distributeInvestmentPortions(_poolIndex, _amount);
        _updateInvestmentState(_poolIndex, _amount);
    }
    
    function _distributeInvestmentPortions(uint256 _poolIndex, uint256 _amount) internal {
        _distributeLevelIncomeInstant(msg.sender, (_amount * LEVEL_INCOME_PCT) / 10000);
        
        uint256 rewardAmt = (_amount * REWARD_PCT) / 10000;
        if (rewardAmt > 0) {
            usdtToken.safeTransfer(rewardWallet, rewardAmt);
            users[msg.sender].rewardPoints += rewardAmt / DECIMALS;
            emit RewardPointsAdded(msg.sender, rewardAmt / DECIMALS);
        }
        
        uint256 reserveAmt = (_amount * RESERVE_PCT) / 10000;
        if (reserveAmt > 0) usdtToken.safeTransfer(reserveWallet, reserveAmt);
        
        uint256 bonusAmt = (_amount * BONUS_POOL_PCT) / 10000;
        if (bonusAmt > 0) {
            bonusPoolBalance += bonusAmt;
            emit BonusPoolContribution(bonusAmt, bonusPoolBalance);
        }
        
        uint256 targetPool = NO_POOL;
        bool hasTarget = false;
        
        if (pools[_poolIndex].isGlobal) {
            address investorRootLeader = findRootLeader(msg.sender);
            
            if (investorRootLeader != address(0) && !rootLeaderPersonalPoolBridged[investorRootLeader]) {
                uint256 personalPool = rootLeaderLastRefundablePool[investorRootLeader];
                if (personalPool != NO_POOL && !pools[personalPool].isGlobal && pools[personalPool].unpaidCapital > 0) {
                    targetPool = personalPool;
                    hasTarget = true;
                    rootLeaderPersonalPoolBridged[investorRootLeader] = true;
                }
            }
            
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
            address rootLeader = poolToRootLeader[_poolIndex];
            if (rootLeader != address(0)) {
                uint256 rootLeaderPool = rootLeaderLastRefundablePool[rootLeader];
                if (rootLeaderPool != NO_POOL && rootLeaderPool < _poolIndex && pools[rootLeaderPool].unpaidCapital > 0) {
                    targetPool = rootLeaderPool;
                    hasTarget = true;
                }
            }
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
        userPoolInvestment[msg.sender][_poolIndex] += _amount;
        if (users[msg.sender].lastROIDistributed == 0) {
            users[msg.sender].lastROIDistributed = block.timestamp / 1 days;
        }
        
        _addTxRecord(msg.sender, _amount, TxType.Investment, _poolIndex, 0);
        emit InvestmentMade(msg.sender, _poolIndex, _amount);
        
        _createPendingBonusEntry(msg.sender, _amount);
        _checkAndFulfillBonusEligibility(msg.sender, _amount);
        
        if (pool.currentFilled >= pool.size) {
            _processPoolFilled(_poolIndex);
        }
    }
    
    function _createPendingBonusEntry(address _investor, uint256 _amount) internal {
        pendingBonusEntries.push(PendingBonusEntry({
            investor: _investor,
            investmentAmount: _amount,
            deadline: block.timestamp + BONUS_ELIGIBILITY_WINDOW,
            fulfilled: false
        }));
        userPendingBonusIndices[_investor].push(pendingBonusEntries.length - 1);
        
        emit BonusEligibilityPending(_investor, _amount, block.timestamp + BONUS_ELIGIBILITY_WINDOW);
    }
    
    function _checkAndFulfillBonusEligibility(address _investor, uint256 _investmentAmount) internal {
        address referrer = users[_investor].referrer;
        if (referrer == address(0)) return;
        
        uint256[] storage pendingIndices = userPendingBonusIndices[referrer];
        
        for (uint256 i = 0; i < pendingIndices.length; i++) {
            uint256 entryIndex = pendingIndices[i];
            PendingBonusEntry storage entry = pendingBonusEntries[entryIndex];
            
            if (entry.fulfilled || block.timestamp > entry.deadline) continue;
            
            if (_investmentAmount >= entry.investmentAmount) {
                entry.fulfilled = true;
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
    
    function distributeBonusPool() external onlyOwner nonReentrant {
        uint256 eligibleCount = bonusEligibleUsers.length;
        require(eligibleCount > 0, "No eligible users");
        require(bonusPoolBalance > 0, "Bonus pool empty");
        
        uint256 totalEligibleAmount = 0;
        for (uint256 i = 0; i < eligibleCount; i++) {
            totalEligibleAmount += bonusEligibleAmount[bonusEligibleUsers[i]];
        }
        
        uint256 distributionAmount = bonusPoolBalance < totalEligibleAmount ? bonusPoolBalance : totalEligibleAmount;
        uint256 distributed = 0;
        
        for (uint256 i = 0; i < eligibleCount; i++) {
            address user = bonusEligibleUsers[i];
            uint256 userEligible = bonusEligibleAmount[user];
            uint256 userShare = (userEligible * distributionAmount) / totalEligibleAmount;
            
            if (userShare > userEligible) userShare = userEligible;
            
            if (userShare > 0) {
                _creditVirtualBalance(user, userShare, "BonusPool");
                distributed += userShare;
                emit BonusReceived(user, userShare);
            }
            
            bonusEligibleAmount[user] = 0;
            isInBonusEligibleList[user] = false;
        }
        
        bonusPoolBalance -= distributed;
        delete bonusEligibleUsers;
        
        emit BonusPoolDistributed(distributed, eligibleCount);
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
        _creditVirtualBalance(msg.sender, amount, "ROIClaim");
        _addTxRecord(msg.sender, amount, TxType.ROIClaim, 0, 0);
        emit ROIClaimed(msg.sender, amount, block.timestamp);
    }

    function _distributeLevelIncomeInstant(address _investor, uint256 _amount) internal {
        address upline = users[_investor].referrer;
        for (uint256 lvl = 0; lvl < levelPercents.length && upline != address(0); lvl++) {
            uint256 amt = (_amount * levelPercents[lvl]) / 10000;
            if (amt > 0) {
                _creditVirtualBalance(upline, amt, "LevelIncome");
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
            
            if (stillOwed == 0 || owed == 0) { qIdx++; continue; }
            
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
            
            _creditVirtualBalance(investor, payable_, "CapitalReturn");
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
        
        currentGlobalPoolNumber++;
        globalPoolNumber[newIdx] = currentGlobalPoolNumber;
        previousGlobalPoolIndex[newIdx] = prevPoolIndex;
        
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
        return findRootLeader(_user) == _rootLeader;
    }

    function isEligibleForGlobal(address _user) public view returns (bool) {
        if (users[_user].eligibleForGlobal) return true;
        address rootLeader = findRootLeader(_user);
        return rootLeader != address(0) && users[rootLeader].eligibleForGlobal;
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

    // ============ MINIMAL VIEW FUNCTIONS (for Viewer contract) ============
    
    function getUser(address _user) external view returns (
        string memory name, string memory email, uint256 activationLevel,
        address referrer, bool isRootLeader, uint256 investedAmount,
        uint256 capitalReturned, uint256 virtualROIBalance, uint256 totalROIDistributed,
        bool eligibleForGlobal, bool isActivated, bool profileCompleted
    ) {
        User storage u = users[_user];
        return (u.name, u.email, u.activationLevel, u.referrer, u.isRootLeader,
                u.investedAmount, u.capitalReturned, u.virtualROIBalance,
                u.totalROIDistributed, u.eligibleForGlobal, u.isActivated, u.profileCompleted);
    }

    function getUserProfile(address _user) external view returns (
        string memory name, string memory email, string memory countryCode, string memory mobileNumber
    ) {
        User storage u = users[_user];
        return (u.name, u.email, u.countryCode, u.mobileNumber);
    }

    function getPoolInfo(uint256 _poolIndex) external view returns (
        uint256 size, uint256 currentFilled, bool isGlobal,
        address poolOwner, uint256 unpaidCapital, uint256 queueLength
    ) {
        if (_poolIndex >= pools.length) revert InvalidPool();
        Pool storage p = pools[_poolIndex];
        return (p.size, p.currentFilled, p.isGlobal, p.owner, p.unpaidCapital, p.refundQueue.length);
    }
    
    function getTotalPools() external view returns (uint256) { return pools.length; }
    function getVirtualBalance(address _user) external view returns (uint256) { return virtualBalance[_user]; }
    function getDirectReferralCount(address _user) external view returns (uint256) { return directReferrals[_user].length; }
    function getDirectReferralAt(address _user, uint256 _index) external view returns (address) { return directReferrals[_user][_index]; }
    function getLevelTeamCountAt(address _user, uint256 _level) external view returns (uint256) { return levelTeamCount[_user][_level]; }
    function getLevelIncomeAt(address _user, uint256 _level) external view returns (uint256) { return levelIncome[_user][_level]; }
    function getUserTxRecordCount(address _user) external view returns (uint256) { return userTxRecords[_user].length; }
    function getUserTxRecordAt(address _user, uint256 _index) external view returns (uint256 amount, uint256 timestamp, TxType txType, uint256 poolIndex, uint256 level) {
        TxRecord storage r = userTxRecords[_user][_index];
        return (r.amount, r.timestamp, r.txType, r.poolIndex, r.level);
    }
    function getRootLeaderPoolAt(address _leader, uint256 _index) external view returns (uint256) { return rootLeaderPools[_leader][_index]; }
    function getRootLeaderPoolCount(address _leader) external view returns (uint256) { return rootLeaderPools[_leader].length; }
    function getPoolInvestment(uint256 _poolIndex, address _investor) external view returns (uint256) { return pools[_poolIndex].investments[_investor]; }
    function getBonusEligibleCount() external view returns (uint256) { return bonusEligibleUsers.length; }
    function getBonusEligibleUserAt(uint256 _index) external view returns (address) { return bonusEligibleUsers[_index]; }
    function getPendingBonusCount() external view returns (uint256) { return pendingBonusEntries.length; }
    function getUserPendingBonusCount(address _user) external view returns (uint256) { return userPendingBonusIndices[_user].length; }
    function getUserPendingBonusIndexAt(address _user, uint256 _index) external view returns (uint256) { return userPendingBonusIndices[_user][_index]; }
    
    // Compact getters for Viewer (reduces stack depth)
    function getUserActivationLevel(address _user) external view returns (uint256) { return users[_user].activationLevel; }
    function getUserFlags(address _user) external view returns (bool isActivated, bool profileCompleted) { return (users[_user].isActivated, users[_user].profileCompleted); }
    function getUserFinancials(address _user) external view returns (uint256 investedAmount, uint256 capitalReturned) { return (users[_user].investedAmount, users[_user].capitalReturned); }
    function getPoolCore(uint256 _poolIndex) external view returns (uint256 size, uint256 filled) { return (pools[_poolIndex].size, pools[_poolIndex].currentFilled); }
    function getPendingBonusEntry(uint256 _index) external view returns (uint256 investmentAmount, uint256 deadline, bool fulfilled) { 
        PendingBonusEntry storage e = pendingBonusEntries[_index];
        return (e.investmentAmount, e.deadline, e.fulfilled);
    }

    // ============ ADMIN FUNCTIONS ============
    
    function setReserveWallet(address _new) external onlyOwner { reserveWallet = _new; }
    function setRewardWallet(address _new) external onlyOwner { rewardWallet = _new; }
    function setUsdtToken(address _new) external onlyOwner { if (_new == address(0)) revert ZeroAddress(); usdtToken = IERC20(_new); }
    function setStToken(address _new) external onlyOwner { if (_new == address(0)) revert ZeroAddress(); stToken = ISTToken(_new); }
    function emergencyWithdraw(IERC20 token, address to, uint256 amount) external onlyOwner { if (to == address(0)) revert ZeroAddress(); token.safeTransfer(to, amount); }
    
    // ============ VIRTUAL WALLET FUNCTIONS ============
    
    function deposit(uint256 _amount) external nonReentrant {
        if (_amount == 0) revert AmountZero();
        usdtToken.safeTransferFrom(msg.sender, address(this), _amount);
        virtualBalance[msg.sender] += _amount;
        _addTxRecord(msg.sender, _amount, TxType.Deposit, 0, 0);
        emit WalletDeposit(msg.sender, _amount);
    }
    
    function withdraw(uint256 _amount) external nonReentrant {
        if (_amount == 0) revert AmountZero();
        if (_amount < 1 * DECIMALS) revert WithdrawMinimum();
        if (virtualBalance[msg.sender] < _amount) revert InsufficientVirtualBalance();
        
        uint256 fee = (_amount * WITHDRAW_FEE_PCT) / 10000;
        uint256 netAmount = _amount - fee;
        
        virtualBalance[msg.sender] -= _amount;
        usdtToken.safeTransfer(msg.sender, netAmount);
        usdtToken.safeTransfer(reserveWallet, fee);
        
        _addTxRecord(msg.sender, _amount, TxType.Withdraw, 0, 0);
        emit WalletWithdraw(msg.sender, _amount, fee, netAmount);
    }
    
    function calculateWithdrawal(uint256 _amount) external pure returns (uint256 fee, uint256 netAmount) {
        fee = (_amount * WITHDRAW_FEE_PCT) / 10000;
        netAmount = _amount - fee;
    }
    
    function _creditVirtualBalance(address _user, uint256 _amount, string memory _reason) internal {
        if (_amount == 0) return;
        virtualBalance[_user] += _amount;
        emit VirtualBalanceCredited(_user, _amount, _reason);
    }
}
