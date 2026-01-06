// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract STToken is ERC20, Ownable {
    IERC20 public immutable usdtToken;
    uint256 public totalLiquidity;
    uint256 public totalMinted;
    uint256 public totalBurned;
    uint256 public constant INITIAL_PRICE = 0.1 * 1e18; // 0.1 USDT

    // Per-user tracking
    mapping(address => uint256) public totalReceivedByUser;
    mapping(address => uint256) public totalBurnedByUser;

    // Transaction history struct
    struct TokenTransfer {
        uint256 usdtAmount;
        uint256 stAmount;
        uint256 timestamp;
        uint8 transferType; // 0 = mint/buy, 1 = transfer_in, 2 = burn/sell
    }

    // User transaction history
    mapping(address => TokenTransfer[]) private userTransferHistory;

    event PriceUpdated(uint256 newBuyPrice, uint256 newSellPrice);
    event TokensMinted(address indexed to, uint256 usdtAmount, uint256 stAmount);
    event TokensBurned(address indexed from, uint256 stAmount, uint256 usdtAmount);

    constructor(address _usdt) ERC20("SpeedTrack Token", "ST") Ownable(msg.sender) {
        usdtToken = IERC20(_usdt);
    }

    function decimals() public pure override returns (uint8) {
        return 18;
    }

    function addLiquidityAndMint(address _to, uint256 _usdtAmount) external {
        require(usdtToken.transferFrom(msg.sender, address(this), _usdtAmount), "Transfer failed");
        totalLiquidity += _usdtAmount;

        uint256 buyPrice = getBuyPrice();
        uint256 tokensToMint = (_usdtAmount * 1e18) / buyPrice;

        // Only mint 90% of the calculated amount
        uint256 mintAmount = (tokensToMint * 90) / 100;

        // Update tracking
        totalMinted += mintAmount;
        totalReceivedByUser[_to] += mintAmount;

        // Record transaction history
        userTransferHistory[_to].push(TokenTransfer({
            usdtAmount: _usdtAmount,
            stAmount: mintAmount,
            timestamp: block.timestamp,
            transferType: 0 // mint/buy
        }));

        _mint(_to, mintAmount);

        emit TokensMinted(_to, _usdtAmount, mintAmount);
        _updatePriceAfterAction();
    }

    function sell(uint256 _amount) external {
        require(_amount > 0, "Amount > 0");
        require(balanceOf(msg.sender) >= _amount, "Insufficient balance");
        
        uint256 usdtOut = (_amount * getSellPrice()) / 1e18;
        require(totalLiquidity >= usdtOut, "Insufficient liquidity");

        // Update tracking
        totalBurned += _amount;
        totalBurnedByUser[msg.sender] += _amount;
        totalLiquidity -= usdtOut;

        // Record transaction history
        userTransferHistory[msg.sender].push(TokenTransfer({
            usdtAmount: usdtOut,
            stAmount: _amount,
            timestamp: block.timestamp,
            transferType: 2 // burn/sell
        }));

        _burn(msg.sender, _amount);
        usdtToken.transfer(msg.sender, usdtOut);

        emit TokensBurned(msg.sender, _amount, usdtOut);
        _updatePriceAfterAction();
    }

    function getBuyPrice() public view returns (uint256) {
        if (totalSupply() == 0) return INITIAL_PRICE;
        return (totalLiquidity * 1e18) / totalSupply();
    }

    function getSellPrice() public view returns (uint256) {
        return (getBuyPrice() * 90) / 100;
    }

    function _updatePriceAfterAction() internal {
        uint256 oldPrice = getBuyPrice();
        uint256 newPrice = totalSupply() > 0 ? (totalLiquidity * 1e18) / totalSupply() : INITIAL_PRICE;

        if (newPrice < oldPrice && totalSupply() > 0) {
            totalLiquidity = (oldPrice * totalSupply()) / 1e18;
        }

        emit PriceUpdated(getBuyPrice(), getSellPrice());
    }

    // ================================================================
    //                     READ FUNCTIONS
    // ================================================================

    function getTotalLiquidity() external view returns (uint256) {
        return totalLiquidity;
    }

    function getTotalAvailableTokens() external view returns (uint256) {
        return totalSupply();
    }

    function getTotalBurnedTokens() external view returns (uint256) {
        return totalBurned;
    }

    function getTotalMintedTokens() external view returns (uint256) {
        return totalMinted;
    }

    function getTotalReceivedByUser(address user) external view returns (uint256) {
        return totalReceivedByUser[user];
    }

    function getTotalBurnedByUser(address user) external view returns (uint256) {
        return totalBurnedByUser[user];
    }

    function getUserTransferCount(address user) external view returns (uint256) {
        return userTransferHistory[user].length;
    }

    function getUserTransferHistory(
        address user,
        uint256 start,
        uint256 limit
    ) external view returns (
        uint256[] memory usdtAmounts,
        uint256[] memory stAmounts,
        uint256[] memory timestamps,
        uint8[] memory types
    ) {
        TokenTransfer[] storage history = userTransferHistory[user];

        uint256 end = start + limit;
        if (end > history.length) end = history.length;
        if (start >= history.length) {
            return (new uint256[](0), new uint256[](0), new uint256[](0), new uint8[](0));
        }

        uint256 size = end - start;

        usdtAmounts = new uint256[](size);
        stAmounts = new uint256[](size);
        timestamps = new uint256[](size);
        types = new uint8[](size);

        for (uint256 i = 0; i < size; i++) {
            TokenTransfer storage t = history[start + i];
            usdtAmounts[i] = t.usdtAmount;
            stAmounts[i] = t.stAmount;
            timestamps[i] = t.timestamp;
            types[i] = t.transferType;
        }
    }

    function getRecentTransfers(
        address user,
        uint256 count
    ) external view returns (
        uint256[] memory usdtAmounts,
        uint256[] memory stAmounts,
        uint256[] memory timestamps,
        uint8[] memory types
    ) {
        TokenTransfer[] storage history = userTransferHistory[user];
        uint256 len = history.length;

        if (len == 0) {
            return (new uint256[](0), new uint256[](0), new uint256[](0), new uint8[](0));
        }

        uint256 size = count > len ? len : count;
        uint256 start = len - size;

        usdtAmounts = new uint256[](size);
        stAmounts = new uint256[](size);
        timestamps = new uint256[](size);
        types = new uint8[](size);

        for (uint256 i = 0; i < size; i++) {
            TokenTransfer storage t = history[start + i];
            usdtAmounts[i] = t.usdtAmount;
            stAmounts[i] = t.stAmount;
            timestamps[i] = t.timestamp;
            types[i] = t.transferType;
        }
    }

    // ================================================================
    //                     ADMIN FUNCTIONS
    // ================================================================

    function withdrawUSDT(address to, uint256 amount) external onlyOwner {
        require(usdtToken.transfer(to, amount), "Transfer failed");
    }
}
