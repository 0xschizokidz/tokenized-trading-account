// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./interfaces/IFeeController.sol";

/**
 * @title FeeController
 * @dev Manages configurable fees for the tokenized trading account system
 * Features:
 * - Configurable fee rates for deposits, redemptions, and staking
 * - Fee collection and distribution
 * - Emergency fee controls
 * - Upgradeable via UUPS proxy pattern
 * - Role-based access control
 */
contract FeeController is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    PausableUpgradeable,
    IFeeController
{
    using SafeERC20 for IERC20;

    // Role definitions
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant FEE_MANAGER_ROLE = keccak256("FEE_MANAGER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");
    bytes32 public constant COLLECTOR_ROLE = keccak256("COLLECTOR_ROLE");

    // Constants
    uint256 public constant BASIS_POINTS = 10000; // 100% = 10000 basis points
    uint256 public constant MAX_FEE_RATE = 1000; // Maximum 10% fee

    // Fee rates in basis points (e.g., 100 = 1%)
    uint256 public depositFeeRate;
    uint256 public redemptionFeeRate;
    uint256 public stakingFeeRate;
    
    // Fee collection settings
    address public feeRecipient;
    bool public feesEnabled;
    
    // Fee statistics
    uint256 public totalFeesCollected;
    uint256 public totalDepositFees;
    uint256 public totalRedemptionFees;
    uint256 public totalStakingFees;
    
    // Fee collection per asset
    mapping(address => uint256) public assetFeesCollected;
    
    // Events
    event FeeRateUpdated(
        string indexed feeType,
        uint256 oldRate,
        uint256 newRate,
        address indexed updatedBy
    );
    
    event FeeCollected(
        address indexed asset,
        uint256 amount,
        string indexed feeType,
        address indexed from
    );
    
    event FeeRecipientUpdated(
        address indexed oldRecipient,
        address indexed newRecipient
    );
    
    event FeesEnabledUpdated(bool enabled);
    
    event FeesWithdrawn(
        address indexed asset,
        uint256 amount,
        address indexed to
    );

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the fee controller
     * @param _admin Address to receive admin roles
     * @param _feeRecipient Address to receive collected fees
     * @param _depositFeeRate Initial deposit fee rate in basis points
     * @param _redemptionFeeRate Initial redemption fee rate in basis points
     * @param _stakingFeeRate Initial staking fee rate in basis points
     */
    function initialize(
        address _admin,
        address _feeRecipient,
        uint256 _depositFeeRate,
        uint256 _redemptionFeeRate,
        uint256 _stakingFeeRate
    ) public initializer {
        require(_admin != address(0), "FeeController: Admin cannot be zero address");
        require(_feeRecipient != address(0), "FeeController: Fee recipient cannot be zero address");
        require(_depositFeeRate <= MAX_FEE_RATE, "FeeController: Deposit fee rate too high");
        require(_redemptionFeeRate <= MAX_FEE_RATE, "FeeController: Redemption fee rate too high");
        require(_stakingFeeRate <= MAX_FEE_RATE, "FeeController: Staking fee rate too high");

        __UUPSUpgradeable_init();
        __AccessControl_init();
        __Pausable_init();

        // Grant roles
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(FEE_MANAGER_ROLE, _admin);
        _grantRole(PAUSER_ROLE, _admin);
        _grantRole(UPGRADER_ROLE, _admin);
        _grantRole(COLLECTOR_ROLE, _admin);

        // Set initial values
        feeRecipient = _feeRecipient;
        depositFeeRate = _depositFeeRate;
        redemptionFeeRate = _redemptionFeeRate;
        stakingFeeRate = _stakingFeeRate;
        feesEnabled = true;
    }

    /**
     * @dev Calculate deposit fee
     * @param amount Deposit amount
     * @return fee Fee amount
     */
    function calculateDepositFee(uint256 amount) external view override returns (uint256 fee) {
        if (!feesEnabled || depositFeeRate == 0) {
            return 0;
        }
        return (amount * depositFeeRate) / BASIS_POINTS;
    }

    /**
     * @dev Calculate redemption fee
     * @param amount Redemption amount
     * @return fee Fee amount
     */
    function calculateRedemptionFee(uint256 amount) external view override returns (uint256 fee) {
        if (!feesEnabled || redemptionFeeRate == 0) {
            return 0;
        }
        return (amount * redemptionFeeRate) / BASIS_POINTS;
    }

    /**
     * @dev Calculate staking fee
     * @param amount Staking amount
     * @return fee Fee amount
     */
    function calculateStakingFee(uint256 amount) external view override returns (uint256 fee) {
        if (!feesEnabled || stakingFeeRate == 0) {
            return 0;
        }
        return (amount * stakingFeeRate) / BASIS_POINTS;
    }

    /**
     * @dev Get deposit fee rate
     * @return rate Fee rate in basis points
     */
    function getDepositFeeRate() external view override returns (uint256 rate) {
        return depositFeeRate;
    }

    /**
     * @dev Get redemption fee rate
     * @return rate Fee rate in basis points
     */
    function getRedemptionFeeRate() external view override returns (uint256 rate) {
        return redemptionFeeRate;
    }

    /**
     * @dev Get staking fee rate
     * @return rate Fee rate in basis points
     */
    function getStakingFeeRate() external view override returns (uint256 rate) {
        return stakingFeeRate;
    }

    /**
     * @dev Check if fees are enabled
     * @return enabled True if fees are enabled
     */
    function areFeesEnabled() external view override returns (bool enabled) {
        return feesEnabled;
    }

    /**
     * @dev Update deposit fee rate
     * @param newRate New fee rate in basis points
     */
    function updateDepositFeeRate(uint256 newRate) external onlyRole(FEE_MANAGER_ROLE) {
        require(newRate <= MAX_FEE_RATE, "FeeController: Fee rate too high");
        uint256 oldRate = depositFeeRate;
        depositFeeRate = newRate;
        emit FeeRateUpdated("deposit", oldRate, newRate, msg.sender);
    }

    /**
     * @dev Update redemption fee rate
     * @param newRate New fee rate in basis points
     */
    function updateRedemptionFeeRate(uint256 newRate) external onlyRole(FEE_MANAGER_ROLE) {
        require(newRate <= MAX_FEE_RATE, "FeeController: Fee rate too high");
        uint256 oldRate = redemptionFeeRate;
        redemptionFeeRate = newRate;
        emit FeeRateUpdated("redemption", oldRate, newRate, msg.sender);
    }

    /**
     * @dev Update staking fee rate
     * @param newRate New fee rate in basis points
     */
    function updateStakingFeeRate(uint256 newRate) external onlyRole(FEE_MANAGER_ROLE) {
        require(newRate <= MAX_FEE_RATE, "FeeController: Fee rate too high");
        uint256 oldRate = stakingFeeRate;
        stakingFeeRate = newRate;
        emit FeeRateUpdated("staking", oldRate, newRate, msg.sender);
    }

    /**
     * @dev Update fee recipient
     * @param newRecipient New fee recipient address
     */
    function updateFeeRecipient(address newRecipient) external onlyRole(ADMIN_ROLE) {
        require(newRecipient != address(0), "FeeController: Fee recipient cannot be zero address");
        address oldRecipient = feeRecipient;
        feeRecipient = newRecipient;
        emit FeeRecipientUpdated(oldRecipient, newRecipient);
    }

    /**
     * @dev Enable or disable fees
     * @param enabled Whether fees should be enabled
     */
    function setFeesEnabled(bool enabled) external onlyRole(ADMIN_ROLE) {
        feesEnabled = enabled;
        emit FeesEnabledUpdated(enabled);
    }

    /**
     * @dev Collect fees from this contract
     * @param asset Address of the asset to collect
     * @param amount Amount to collect
     * @param feeType Type of fee being collected
     */
    function collectFee(
        address asset,
        uint256 amount,
        string calldata feeType
    ) external whenNotPaused {
        require(amount > 0, "FeeController: Amount must be greater than zero");
        
        // Update statistics
        totalFeesCollected += amount;
        assetFeesCollected[asset] += amount;
        
        if (keccak256(bytes(feeType)) == keccak256(bytes("deposit"))) {
            totalDepositFees += amount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("redemption"))) {
            totalRedemptionFees += amount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("staking"))) {
            totalStakingFees += amount;
        }
        
        emit FeeCollected(asset, amount, feeType, msg.sender);
    }

    /**
     * @dev Withdraw collected fees
     * @param asset Address of the asset to withdraw
     * @param amount Amount to withdraw
     * @param to Address to send fees to
     */
    function withdrawFees(
        address asset,
        uint256 amount,
        address to
    ) external onlyRole(COLLECTOR_ROLE) {
        require(to != address(0), "FeeController: Cannot withdraw to zero address");
        require(amount > 0, "FeeController: Amount must be greater than zero");
        
        IERC20(asset).safeTransfer(to, amount);
        emit FeesWithdrawn(asset, amount, to);
    }

    /**
     * @dev Get fee statistics
     * @return _totalFeesCollected Total fees collected across all assets
     * @return _totalDepositFees Total deposit fees collected
     * @return _totalRedemptionFees Total redemption fees collected
     * @return _totalStakingFees Total staking fees collected
     */
    function getFeeStats() external view returns (
        uint256 _totalFeesCollected,
        uint256 _totalDepositFees,
        uint256 _totalRedemptionFees,
        uint256 _totalStakingFees
    ) {
        return (
            totalFeesCollected,
            totalDepositFees,
            totalRedemptionFees,
            totalStakingFees
        );
    }

    /**
     * @dev Get asset-specific fee collection amount
     * @param asset Address of the asset
     * @return amount Amount of fees collected for this asset
     */
    function getAssetFeesCollected(address asset) external view returns (uint256 amount) {
        return assetFeesCollected[asset];
    }

    /**
     * @dev Emergency pause function
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause function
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