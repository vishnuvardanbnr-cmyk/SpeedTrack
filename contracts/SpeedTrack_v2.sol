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
    uint256 public constant INITIAL_POOL_SIZE = 500 * DECIMALS;
    uint256 public constant INITIAL_GLOBAL_POOL_SIZE = 40500 * DECIMALS;
    uint256 public constant POOL_MULTIPLIER = 3;
    uint256 public constant PERSONAL_POOLS_LIMIT = 4;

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

    string public constant ADMIN_REFERRAL_CODE = "SpeedTrack";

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
        
        uint256 maxPoolShare = (pool.size * 10000) / 10000;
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
            // First priority: Each team's personal pool until fully refunded
            // This allows each team to get their personal pool refunded first
            address investorRootLeader = findRootLeader(msg.sender);
            if (investorRootLeader != address(0)) {
                uint256 personalPool = rootLeaderLastRefundablePool[investorRootLeader];
                if (personalPool != NO_POOL && !pools[personalPool].isGlobal && pools[personalPool].unpaidCapital > 0) {
                    targetPool = personalPool;
                    hasTarget = true;
                }
            }
            
            // Second priority: Previous global pools in FCFS order
            // Once personal pool is fully refunded, go to global chain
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
        pool.unpaidCapital += _amount;
        userPoolInvestment[msg.sender][_poolIndex] += _amount;
        
        users[msg.sender].investedAmount += _amount;
        
        if (!pool.refundPresent[msg.sender]) {
            pool.refundQueue.push(msg.sender);
            pool.refundIndex[msg.sender] = pool.refundQueue.length - 1;
            pool.refundPresent[msg.sender] = true;
        }
        
        _addTxRecord(msg.sender, _amount, TxType.Investment, _poolIndex, 0);
        
        _addBonusPendingEntry(msg.sender, _amount);
        
        emit InvestmentMade(msg.sender, _poolIndex, _amount);
        
        if (pool.currentFilled >= pool.size) {
            _processPoolFilled(_poolIndex);
        }
    }

    function _distributeLevelIncomeInstant(address _investor, uint256 _totalLevelIncome) internal {
        address referrer = users[_investor].referrer;
        
        for (uint256 level = 0; level < 12 && referrer != address(0); level++) {
            uint256 levelAmt = (_totalLevelIncome * levelPercents[level]) / 10000;
            
            if (levelAmt > 0 && users[referrer].isActivated) {
                _creditVirtualBalance(referrer, levelAmt, "LevelIncome");
                levelIncome[referrer][level] += levelAmt;
                totalLevelIncomeEarned[referrer] += levelAmt;
                _addTxRecord(referrer, levelAmt, TxType.LevelIncome, 0, level + 1);
                emit LevelIncomeDistributed(referrer, levelAmt, level + 1);
            }
            
            referrer = users[referrer].referrer;
        }
    }

    function _distributeSTToPreviousPool(uint256 _prevPoolIndex, uint256 _stAmount) internal {
        if (_stAmount == 0 || _prevPoolIndex == NO_POOL) return;
        
        Pool storage prevPool = pools[_prevPoolIndex];
        uint256 investorCount = prevPool.investors.length;
        if (investorCount == 0) return;
        
        uint256 poolTotalInvestment = prevPool.currentFilled;
        if (poolTotalInvestment == 0) return;
        
        for (uint256 i = 0; i < investorCount; i++) {
            address investor = prevPool.investors[i];
            uint256 investorShare = prevPool.investments[investor];
            if (investorShare > 0) {
                uint256 stShare = (_stAmount * investorShare) / poolTotalInvestment;
                if (stShare > 0) {
                    try stToken.addLiquidityAndMint(investor, stShare) {
                        emit STTokensDistributed(investor, stShare);
                    } catch {}
                }
            }
        }
    }

    function _distributeFCFSReturn(uint256 _targetPoolIndex, uint256 _returnAmount) internal {
        if (_returnAmount == 0 || _targetPoolIndex == NO_POOL) return;
        
        Pool storage targetPool = pools[_targetPoolIndex];
        if (targetPool.unpaidCapital == 0) return;
        
        uint256 remaining = _returnAmount;
        uint256 queueLen = targetPool.refundQueue.length;
        
        for (uint256 i = 0; i < queueLen && remaining > 0; i++) {
            remaining = _processInvestorRefund(targetPool, _targetPoolIndex, targetPool.refundQueue[i], remaining);
        }
    }
    
    function _processInvestorRefund(Pool storage _pool, uint256 _poolIndex, address _investor, uint256 _remaining) internal returns (uint256) {
        uint256 investorPrincipal = _pool.investments[_investor];
        uint256 alreadyReturned = users[_investor].capitalReturned;
        
        if (investorPrincipal <= alreadyReturned) return _remaining;
        
        uint256 owed = investorPrincipal - alreadyReturned;
        uint256 toReturn = owed > _remaining ? _remaining : owed;
        
        uint256 roiDeducted = _deductROI(_investor, toReturn);
        
        _creditVirtualBalance(_investor, toReturn - roiDeducted, "CapitalReturn");
        users[_investor].capitalReturned += toReturn;
        _pool.unpaidCapital -= toReturn;
        
        _addTxRecord(_investor, toReturn, TxType.Refund, _poolIndex, 0);
        emit CapitalReturned(_investor, _poolIndex, toReturn, roiDeducted);
        
        return _remaining - toReturn;
    }
    
    function _deductROI(address _investor, uint256 _toReturn) internal returns (uint256 roiDeducted) {
        uint256 pendingROI = users[_investor].virtualROIBalance;
        if (pendingROI > 0) {
            uint256 maxDeduction = (_toReturn * 50) / 100;
            roiDeducted = pendingROI > maxDeduction ? maxDeduction : pendingROI;
            users[_investor].virtualROIBalance -= roiDeducted;
            users[_investor].roiDeductionApplied += roiDeducted;
        }
    }

    function _processPoolFilled(uint256 _poolIndex) internal {
        Pool storage pool = pools[_poolIndex];
        
        for (uint256 i = 0; i < pool.investors.length; i++) {
            address inv = pool.investors[i];
            if (!pool.refundPresent[inv]) {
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
    function getRootLeaderPoolCount(address _leader) external view returns (uint256) { return rootLeaderPools[_leader].length; }
    function getUserPoolInvestment(address _user, uint256 _poolIndex) external view returns (uint256) { return userPoolInvestment[_user][_poolIndex]; }
    function getUserTxRecordCount(address _user) external view returns (uint256) { return userTxRecords[_user].length; }
    function getUserTxRecordAt(address _user, uint256 _index) external view returns (uint256 amount, uint256 timestamp, TxType txType, uint256 poolIndex, uint256 level) {
        TxRecord storage r = userTxRecords[_user][_index];
        return (r.amount, r.timestamp, r.txType, r.poolIndex, r.level);
    }
    function getLevelTeamCount(address _user, uint256 _level) external view returns (uint256) { return levelTeamCount[_user][_level]; }
    function getLevelIncome(address _user, uint256 _level) external view returns (uint256) { return levelIncome[_user][_level]; }
    function getPendingBonusEntry(uint256 _index) external view returns (uint256 investmentAmount, uint256 deadline, bool fulfilled) { 
        PendingBonusEntry storage e = pendingBonusEntries[_index];
        return (e.investmentAmount, e.deadline, e.fulfilled);
    }

    // ============ BONUS POOL FUNCTIONS ============
    
    function _addBonusPendingEntry(address _investor, uint256 _investmentAmount) internal {
        uint256 deadline = block.timestamp + BONUS_ELIGIBILITY_WINDOW;
        pendingBonusEntries.push(PendingBonusEntry({
            investor: _investor,
            investmentAmount: _investmentAmount,
            deadline: deadline,
            fulfilled: false
        }));
        userPendingBonusIndices[_investor].push(pendingBonusEntries.length - 1);
        emit BonusEligibilityPending(_investor, _investmentAmount, deadline);
    }

    function confirmBonusEligibility(uint256[] calldata _entryIndices) external {
        for (uint256 i = 0; i < _entryIndices.length; i++) {
            uint256 idx = _entryIndices[i];
            if (idx >= pendingBonusEntries.length) continue;
            
            PendingBonusEntry storage entry = pendingBonusEntries[idx];
            if (entry.fulfilled) continue;
            if (block.timestamp > entry.deadline) continue;
            
            entry.fulfilled = true;
            address investor = entry.investor;
            uint256 amount = entry.investmentAmount;
            
            if (!isInBonusEligibleList[investor]) {
                bonusEligibleUsers.push(investor);
                isInBonusEligibleList[investor] = true;
            }
            bonusEligibleAmount[investor] += amount;
            
            emit BonusEligibilityConfirmed(investor, amount);
        }
    }

    function distributeBonusPool() external onlyOwner {
        uint256 totalEligible = 0;
        for (uint256 i = 0; i < bonusEligibleUsers.length; i++) {
            totalEligible += bonusEligibleAmount[bonusEligibleUsers[i]];
        }
        
        if (totalEligible == 0 || bonusPoolBalance == 0) return;
        
        uint256 distributed = 0;
        for (uint256 i = 0; i < bonusEligibleUsers.length; i++) {
            address user = bonusEligibleUsers[i];
            uint256 userAmount = bonusEligibleAmount[user];
            if (userAmount > 0) {
                uint256 share = (bonusPoolBalance * userAmount) / totalEligible;
                if (share > 0) {
                    _creditVirtualBalance(user, share, "BonusPool");
                    distributed += share;
                    emit BonusReceived(user, share);
                }
                bonusEligibleAmount[user] = 0;
            }
        }
        
        bonusPoolBalance -= distributed;
        delete bonusEligibleUsers;
        
        emit BonusPoolDistributed(distributed, bonusEligibleUsers.length);
    }

    // ============ ROI FUNCTIONS ============
    
    function distributeROI(address[] calldata _users, uint256[] calldata _amounts) external onlyOwner {
        if (_users.length != _amounts.length) revert LengthMismatch();
        
        for (uint256 i = 0; i < _users.length; i++) {
            address user = _users[i];
            uint256 amount = _amounts[i];
            
            if (amount > 0 && users[user].isActivated) {
                users[user].virtualROIBalance += amount;
                users[user].totalROIDistributed += amount;
                users[user].lastROIDistributed = block.timestamp;
                emit ROIVirtualAdded(user, amount, block.timestamp / 1 days);
            }
        }
    }

    function claimROI() external nonReentrant {
        User storage user = users[msg.sender];
        if (!user.isActivated) revert NotActivated();
        
        uint256 claimable = user.virtualROIBalance;
        if (claimable == 0) revert NoROI();
        
        user.virtualROIBalance = 0;
        _creditVirtualBalance(msg.sender, claimable, "ROIClaim");
        
        _addTxRecord(msg.sender, claimable, TxType.ROIClaim, 0, 0);
        emit ROIClaimed(msg.sender, claimable, block.timestamp);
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
