// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./AccountToken.sol";
import "./interfaces/IFeeController.sol";

/**
 * @title Vault
 * @dev Manages deposits and redemptions for the tokenized trading account system
 * Features:
 * - Deposit underlying assets and mint AccountTokens
 * - Redeem AccountTokens for underlying assets
 * - Fee integration for deposits and redemptions
 * - Upgradeable via UUPS proxy pattern
 * - Emergency pause functionality
 * - Reentrancy protection
 */
contract Vault is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    PausableUpgradeable,
    ReentrancyGuardUpgradeable
{
    using SafeERC20 for IERC20;

    // Role definitions
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");
    bytes32 public constant MANAGER_ROLE = keccak256("MANAGER_ROLE");

    // State variables
    AccountToken public accountToken;
    IERC20 public underlyingAsset;
    IFeeController public feeController;
    
    uint256 public totalDeposits;
    uint256 public totalRedemptions;
    uint256 public minimumDeposit;
    uint256 public minimumRedemption;
    
    // Exchange rate precision (1e18 = 1:1 ratio)
    uint256 public constant EXCHANGE_RATE_PRECISION = 1e18;
    
    // Mapping to track user deposits
    mapping(address => uint256) public userDeposits;
    mapping(address => uint256) public userRedemptions;

    // Events
    event Deposit(
        address indexed user,
        uint256 underlyingAmount,
        uint256 tokenAmount,
        uint256 fee,
        uint256 timestamp
    );
    
    event Redemption(
        address indexed user,
        uint256 tokenAmount,
        uint256 underlyingAmount,
        uint256 fee,
        uint256 timestamp
    );
    
    event FeeControllerUpdated(address indexed oldController, address indexed newController);
    event MinimumDepositUpdated(uint256 oldMinimum, uint256 newMinimum);
    event MinimumRedemptionUpdated(uint256 oldMinimum, uint256 newMinimum);
    event EmergencyWithdrawal(address indexed asset, uint256 amount, address indexed to);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the vault
     * @param _accountToken Address of the AccountToken contract
     * @param _underlyingAsset Address of the underlying asset (e.g., USDC)
     * @param _feeController Address of the fee controller
     * @param _admin Address to receive admin roles
     * @param _minimumDeposit Minimum deposit amount
     * @param _minimumRedemption Minimum redemption amount
     */
    function initialize(
        address _accountToken,
        address _underlyingAsset,
        address _feeController,
        address _admin,
        uint256 _minimumDeposit,
        uint256 _minimumRedemption
    ) public initializer {
        require(_accountToken != address(0), "Vault: AccountToken cannot be zero address");
        require(_underlyingAsset != address(0), "Vault: Underlying asset cannot be zero address");
        require(_feeController != address(0), "Vault: Fee controller cannot be zero address");
        require(_admin != address(0), "Vault: Admin cannot be zero address");

        __UUPSUpgradeable_init();
        __AccessControl_init();
        __Pausable_init();
        __ReentrancyGuard_init();

        accountToken = AccountToken(_accountToken);
        underlyingAsset = IERC20(_underlyingAsset);
        feeController = IFeeController(_feeController);
        minimumDeposit = _minimumDeposit;
        minimumRedemption = _minimumRedemption;

        // Grant roles
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(PAUSER_ROLE, _admin);
        _grantRole(UPGRADER_ROLE, _admin);
        _grantRole(MANAGER_ROLE, _admin);
    }

    /**
     * @dev Deposit underlying assets and receive AccountTokens
     * @param amount Amount of underlying asset to deposit
     * @return tokenAmount Amount of AccountTokens minted
     */
    function deposit(uint256 amount) external whenNotPaused nonReentrant returns (uint256 tokenAmount) {
        require(amount >= minimumDeposit, "Vault: Amount below minimum deposit");
        require(amount > 0, "Vault: Amount must be greater than zero");

        // Calculate fee
        uint256 depositFee = feeController.calculateDepositFee(amount);
        uint256 netAmount = amount - depositFee;
        
        // Calculate token amount to mint (1:1 ratio for now, can be modified for different exchange rates)
        tokenAmount = netAmount;
        
        // Transfer underlying asset from user
        underlyingAsset.safeTransferFrom(msg.sender, address(this), amount);
        
        // Transfer fee to fee controller if applicable
        if (depositFee > 0) {
            underlyingAsset.safeTransfer(address(feeController), depositFee);
        }
        
        // Mint AccountTokens to user
        accountToken.mint(msg.sender, tokenAmount);
        
        // Update state
        totalDeposits += amount;
        userDeposits[msg.sender] += amount;
        
        emit Deposit(msg.sender, amount, tokenAmount, depositFee, block.timestamp);
    }

    /**
     * @dev Redeem AccountTokens for underlying assets
     * @param tokenAmount Amount of AccountTokens to redeem
     * @return netAmount Amount of underlying asset returned after fees
     */
    function redeem(uint256 tokenAmount) external whenNotPaused nonReentrant returns (uint256 netAmount) {
        require(tokenAmount >= minimumRedemption, "Vault: Amount below minimum redemption");
        require(tokenAmount > 0, "Vault: Amount must be greater than zero");
        require(accountToken.balanceOf(msg.sender) >= tokenAmount, "Vault: Insufficient token balance");

        // Calculate underlying amount (1:1 ratio for now)
        uint256 underlyingAmount = tokenAmount;
        
        // Calculate fee
        uint256 redemptionFee = feeController.calculateRedemptionFee(underlyingAmount);
        netAmount = underlyingAmount - redemptionFee;
        
        require(underlyingAsset.balanceOf(address(this)) >= underlyingAmount, "Vault: Insufficient vault balance");
        
        // Burn AccountTokens from user
        accountToken.burn(msg.sender, tokenAmount);
        
        // Transfer fee to fee controller if applicable
        if (redemptionFee > 0) {
            underlyingAsset.safeTransfer(address(feeController), redemptionFee);
        }
        
        // Transfer net underlying asset to user
        underlyingAsset.safeTransfer(msg.sender, netAmount);
        
        // Update state
        totalRedemptions += underlyingAmount;
        userRedemptions[msg.sender] += underlyingAmount;
        
        emit Redemption(msg.sender, tokenAmount, underlyingAmount, redemptionFee, block.timestamp);
    }

    /**
     * @dev Preview deposit - calculate tokens that would be minted
     * @param amount Amount of underlying asset
     * @return tokenAmount Amount of tokens that would be minted
     * @return fee Fee that would be charged
     */
    function previewDeposit(uint256 amount) external view returns (uint256 tokenAmount, uint256 fee) {
        fee = feeController.calculateDepositFee(amount);
        tokenAmount = amount - fee;
    }

    /**
     * @dev Preview redemption - calculate underlying that would be returned
     * @param tokenAmount Amount of tokens to redeem
     * @return underlyingAmount Amount of underlying that would be returned
     * @return fee Fee that would be charged
     */
    function previewRedemption(uint256 tokenAmount) external view returns (uint256 underlyingAmount, uint256 fee) {
        underlyingAmount = tokenAmount;
        fee = feeController.calculateRedemptionFee(underlyingAmount);
    }

    /**
     * @dev Get vault statistics
     * @return totalAssets Total underlying assets in vault
     * @return totalSupply Total AccountToken supply
     * @return exchangeRate Current exchange rate (underlying per token)
     */
    function getVaultStats() external view returns (
        uint256 totalAssets,
        uint256 totalSupply,
        uint256 exchangeRate
    ) {
        totalAssets = underlyingAsset.balanceOf(address(this));
        totalSupply = accountToken.totalSupply();
        exchangeRate = totalSupply > 0 ? (totalAssets * EXCHANGE_RATE_PRECISION) / totalSupply : EXCHANGE_RATE_PRECISION;
    }

    /**
     * @dev Update fee controller
     * @param newFeeController Address of new fee controller
     */
    function updateFeeController(address newFeeController) external onlyRole(ADMIN_ROLE) {
        require(newFeeController != address(0), "Vault: Fee controller cannot be zero address");
        address oldController = address(feeController);
        feeController = IFeeController(newFeeController);
        emit FeeControllerUpdated(oldController, newFeeController);
    }

    /**
     * @dev Update minimum deposit amount
     * @param newMinimum New minimum deposit amount
     */
    function updateMinimumDeposit(uint256 newMinimum) external onlyRole(MANAGER_ROLE) {
        uint256 oldMinimum = minimumDeposit;
        minimumDeposit = newMinimum;
        emit MinimumDepositUpdated(oldMinimum, newMinimum);
    }

    /**
     * @dev Update minimum redemption amount
     * @param newMinimum New minimum redemption amount
     */
    function updateMinimumRedemption(uint256 newMinimum) external onlyRole(MANAGER_ROLE) {
        uint256 oldMinimum = minimumRedemption;
        minimumRedemption = newMinimum;
        emit MinimumRedemptionUpdated(oldMinimum, newMinimum);
    }

    /**
     * @dev Emergency withdrawal function
     * @param asset Address of asset to withdraw
     * @param amount Amount to withdraw
     * @param to Address to send assets to
     */
    function emergencyWithdraw(
        address asset,
        uint256 amount,
        address to
    ) external onlyRole(ADMIN_ROLE) {
        require(to != address(0), "Vault: Cannot withdraw to zero address");
        IERC20(asset).safeTransfer(to, amount);
        emit EmergencyWithdrawal(asset, amount, to);
    }

    /**
     * @dev Pause the contract
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /**
     * @dev Override required by AccessControlUpgradeable
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(AccessControlUpgradeable)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    /**
     * @dev Override required by UUPSUpgradeable
     */
    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyRole(UPGRADER_ROLE)
    {}

    /**
     * @dev Get version of the contract
     * @return Version string
     */
    function version() public pure returns (string memory) {
        return "1.0.0";
    }
}