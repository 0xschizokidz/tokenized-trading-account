// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/math/Math.sol";
import "./interfaces/IFeeController.sol";

/**
 * @title StakingRewards
 * @dev Staking contract with reward distribution for the tokenized trading account system
 * Features:
 * - Stake/unstake functionality with configurable lock periods
 * - Reward distribution based on staking duration and amount
 * - Fee integration for staking operations
 * - Emergency withdrawal capabilities
 * - Upgradeable via UUPS proxy pattern
 * - Role-based access control
 */
contract StakingRewards is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    PausableUpgradeable,
    ReentrancyGuardUpgradeable
{
    using SafeERC20 for IERC20;
    using Math for uint256;

    // Role definitions
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant REWARDS_MANAGER_ROLE = keccak256("REWARDS_MANAGER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");

    // Constants
    uint256 public constant PRECISION = 1e18;
    uint256 public constant MIN_STAKE_AMOUNT = 1e6; // Minimum stake amount (1 USDC with 6 decimals)
    uint256 public constant MAX_LOCK_PERIOD = 365 days; // Maximum lock period
    uint256 public constant MIN_LOCK_PERIOD = 1 days; // Minimum lock period

    // Tokens
    IERC20 public stakingToken; // Token to be staked (AccountToken)
    IERC20 public rewardToken; // Token used for rewards (could be same as staking token)
    
    // Fee controller
    IFeeController public feeController;
    
    // Staking parameters
    uint256 public rewardRate; // Rewards per second per token staked
    uint256 public lastUpdateTime;
    uint256 public rewardPerTokenStored;
    uint256 public totalStaked;
    uint256 public rewardsDuration; // Duration over which rewards are distributed
    uint256 public periodFinish; // When current reward period ends
    
    // Lock period multipliers (basis points)
    mapping(uint256 => uint256) public lockPeriodMultipliers;
    uint256[] public availableLockPeriods;
    
    // User staking data
    struct StakeInfo {
        uint256 amount; // Amount staked
        uint256 lockPeriod; // Lock period in seconds
        uint256 stakeTime; // When the stake was created
        uint256 unlockTime; // When the stake can be withdrawn
        uint256 rewardPerTokenPaid; // Reward per token paid for this stake
        uint256 rewards; // Accumulated rewards
        bool active; // Whether the stake is active
    }
    
    mapping(address => StakeInfo[]) public userStakes;
    mapping(address => uint256) public userRewardPerTokenPaid;
    mapping(address => uint256) public rewards;
    mapping(address => uint256) public totalUserStaked;
    
    // Reward distribution
    uint256 public totalRewardsDistributed;
    uint256 public totalRewardsRemaining;
    
    // Events
    event Staked(
        address indexed user,
        uint256 indexed stakeIndex,
        uint256 amount,
        uint256 lockPeriod,
        uint256 unlockTime
    );
    
    event Unstaked(
        address indexed user,
        uint256 indexed stakeIndex,
        uint256 amount,
        uint256 rewards
    );
    
    event RewardPaid(
        address indexed user,
        uint256 reward
    );
    
    event RewardAdded(
        uint256 reward,
        uint256 duration
    );
    
    event RewardRateUpdated(
        uint256 oldRate,
        uint256 newRate
    );
    
    event LockPeriodMultiplierUpdated(
        uint256 lockPeriod,
        uint256 multiplier
    );
    
    event EmergencyWithdraw(
        address indexed user,
        uint256 indexed stakeIndex,
        uint256 amount
    );
    
    event FeeControllerUpdated(
        address indexed oldController,
        address indexed newController
    );

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the staking rewards contract
     * @param _admin Address to receive admin roles
     * @param _stakingToken Address of the token to be staked
     * @param _rewardToken Address of the reward token
     * @param _feeController Address of the fee controller
     * @param _rewardsDuration Duration for reward distribution
     */
    function initialize(
        address _admin,
        address _stakingToken,
        address _rewardToken,
        address _feeController,
        uint256 _rewardsDuration
    ) public initializer {
        require(_admin != address(0), "StakingRewards: Admin cannot be zero address");
        require(_stakingToken != address(0), "StakingRewards: Staking token cannot be zero address");
        require(_rewardToken != address(0), "StakingRewards: Reward token cannot be zero address");
        require(_rewardsDuration > 0, "StakingRewards: Rewards duration must be greater than zero");

        __UUPSUpgradeable_init();
        __AccessControl_init();
        __Pausable_init();
        __ReentrancyGuard_init();

        // Grant roles
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(REWARDS_MANAGER_ROLE, _admin);
        _grantRole(PAUSER_ROLE, _admin);
        _grantRole(UPGRADER_ROLE, _admin);

        // Set contract addresses
        stakingToken = IERC20(_stakingToken);
        rewardToken = IERC20(_rewardToken);
        if (_feeController != address(0)) {
            feeController = IFeeController(_feeController);
        }
        
        // Set initial parameters
        rewardsDuration = _rewardsDuration;
        lastUpdateTime = block.timestamp;
        
        // Set default lock period multipliers
        _setLockPeriodMultiplier(MIN_LOCK_PERIOD, 10000); // 1.00x for minimum lock period (1 day)
        _setLockPeriodMultiplier(7 days, 10500); // 1.05x for 1 week
        _setLockPeriodMultiplier(30 days, 11500); // 1.15x for 1 month
        _setLockPeriodMultiplier(90 days, 13000); // 1.30x for 3 months
        _setLockPeriodMultiplier(180 days, 15000); // 1.50x for 6 months
        _setLockPeriodMultiplier(365 days, 20000); // 2.00x for 1 year
    }

    /**
     * @dev Update reward variables
     */
    modifier updateReward(address account) {
        rewardPerTokenStored = rewardPerToken();
        lastUpdateTime = lastTimeRewardApplicable();
        if (account != address(0)) {
            rewards[account] = earned(account);
            userRewardPerTokenPaid[account] = rewardPerTokenStored;
        }
        _;
    }

    /**
     * @dev Get the last time rewards are applicable
     * @return timestamp Last applicable time
     */
    function lastTimeRewardApplicable() public view returns (uint256) {
        return Math.min(block.timestamp, periodFinish);
    }

    /**
     * @dev Get reward per token
     * @return rewardPerTokenValue Reward per token value
     */
    function rewardPerToken() public view returns (uint256) {
        if (totalStaked == 0) {
            return rewardPerTokenStored;
        }
        return
            rewardPerTokenStored +
            (((lastTimeRewardApplicable() - lastUpdateTime) * rewardRate * PRECISION) / totalStaked);
    }

    /**
     * @dev Get earned rewards for an account
     * @param account User address
     * @return earnedAmount Earned reward amount
     */
    function earned(address account) public view returns (uint256) {
        return
            ((totalUserStaked[account] * (rewardPerToken() - userRewardPerTokenPaid[account])) / PRECISION) +
            rewards[account];
    }

    /**
     * @dev Stake tokens with a specific lock period
     * @param amount Amount to stake
     * @param lockPeriod Lock period in seconds
     */
    function stake(uint256 amount, uint256 lockPeriod)
        external
        nonReentrant
        whenNotPaused
        updateReward(msg.sender)
    {
        require(amount >= MIN_STAKE_AMOUNT, "StakingRewards: Amount below minimum");
        require(lockPeriod >= MIN_LOCK_PERIOD, "StakingRewards: Lock period too short");
        require(lockPeriod <= MAX_LOCK_PERIOD, "StakingRewards: Lock period too long");
        require(lockPeriodMultipliers[lockPeriod] > 0, "StakingRewards: Invalid lock period");

        // Calculate fee if fee controller is set
        uint256 fee = 0;
        if (address(feeController) != address(0) && feeController.areFeesEnabled()) {
            fee = feeController.calculateStakingFee(amount);
        }

        uint256 stakeAmount = amount - fee;
        require(stakeAmount > 0, "StakingRewards: Stake amount after fees must be greater than zero");

        // Transfer tokens from user
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        
        // Transfer fee if applicable
        if (fee > 0) {
            stakingToken.safeTransfer(address(feeController), fee);
        }

        // Apply lock period multiplier to effective staking amount
        uint256 effectiveAmount = (stakeAmount * lockPeriodMultipliers[lockPeriod]) / 10000;
        
        // Create stake info
        uint256 unlockTime = block.timestamp + lockPeriod;
        userStakes[msg.sender].push(StakeInfo({
            amount: stakeAmount,
            lockPeriod: lockPeriod,
            stakeTime: block.timestamp,
            unlockTime: unlockTime,
            rewardPerTokenPaid: rewardPerTokenStored,
            rewards: 0,
            active: true
        }));
        
        // Update totals
        totalStaked += effectiveAmount;
        totalUserStaked[msg.sender] += effectiveAmount;
        
        uint256 stakeIndex = userStakes[msg.sender].length - 1;
        emit Staked(msg.sender, stakeIndex, stakeAmount, lockPeriod, unlockTime);
    }

    /**
     * @dev Unstake tokens from a specific stake
     * @param stakeIndex Index of the stake to unstake
     */
    function unstake(uint256 stakeIndex)
        external
        nonReentrant
        updateReward(msg.sender)
    {
        require(stakeIndex < userStakes[msg.sender].length, "StakingRewards: Invalid stake index");
        
        StakeInfo storage stakeInfo = userStakes[msg.sender][stakeIndex];
        require(stakeInfo.active, "StakingRewards: Stake not active");
        require(block.timestamp >= stakeInfo.unlockTime, "StakingRewards: Stake still locked");
        
        uint256 amount = stakeInfo.amount;
        uint256 effectiveAmount = (amount * lockPeriodMultipliers[stakeInfo.lockPeriod]) / 10000;
        
        // Calculate and pay rewards
        uint256 reward = earned(msg.sender);
        if (reward > 0) {
            rewards[msg.sender] = 0;
            rewardToken.safeTransfer(msg.sender, reward);
            totalRewardsDistributed += reward;
            emit RewardPaid(msg.sender, reward);
        }
        
        // Update totals
        totalStaked -= effectiveAmount;
        totalUserStaked[msg.sender] -= effectiveAmount;
        
        // Mark stake as inactive
        stakeInfo.active = false;
        
        // Transfer staked tokens back to user
        stakingToken.safeTransfer(msg.sender, amount);
        
        emit Unstaked(msg.sender, stakeIndex, amount, reward);
    }

    /**
     * @dev Claim rewards without unstaking
     */
    function claimRewards() external nonReentrant updateReward(msg.sender) {
        uint256 reward = rewards[msg.sender];
        if (reward > 0) {
            rewards[msg.sender] = 0;
            rewardToken.safeTransfer(msg.sender, reward);
            totalRewardsDistributed += reward;
            emit RewardPaid(msg.sender, reward);
        }
    }

    /**
     * @dev Emergency unstake without rewards (admin only)
     * @param user User address
     * @param stakeIndex Stake index
     */
    function emergencyUnstake(address user, uint256 stakeIndex)
        external
        onlyRole(ADMIN_ROLE)
        nonReentrant
    {
        require(stakeIndex < userStakes[user].length, "StakingRewards: Invalid stake index");
        
        StakeInfo storage stakeInfo = userStakes[user][stakeIndex];
        require(stakeInfo.active, "StakingRewards: Stake not active");
        
        uint256 amount = stakeInfo.amount;
        uint256 effectiveAmount = (amount * lockPeriodMultipliers[stakeInfo.lockPeriod]) / 10000;
        
        // Update totals
        totalStaked -= effectiveAmount;
        totalUserStaked[user] -= effectiveAmount;
        
        // Mark stake as inactive
        stakeInfo.active = false;
        
        // Transfer staked tokens back to user
        stakingToken.safeTransfer(user, amount);
        
        emit EmergencyWithdraw(user, stakeIndex, amount);
    }

    /**
     * @dev Add rewards to the contract
     * @param reward Amount of rewards to add
     */
    function notifyRewardAmount(uint256 reward)
        external
        onlyRole(REWARDS_MANAGER_ROLE)
        updateReward(address(0))
    {
        require(reward > 0, "StakingRewards: Reward amount must be greater than zero");
        
        if (block.timestamp >= periodFinish) {
            rewardRate = reward / rewardsDuration;
        } else {
            uint256 remaining = periodFinish - block.timestamp;
            uint256 leftover = remaining * rewardRate;
            rewardRate = (reward + leftover) / rewardsDuration;
        }

        // Ensure the provided reward amount is not more than the balance in the contract.
        // This keeps the reward rate in the right range, preventing overflows due to
        // very high values of rewardRate in the earned and rewardsPerToken functions;
        // Reward + leftover must be less than 2^256 / 10^18 to avoid overflow.
        uint256 balance = rewardToken.balanceOf(address(this));
        require(rewardRate <= balance / rewardsDuration, "StakingRewards: Provided reward too high");

        lastUpdateTime = block.timestamp;
        periodFinish = block.timestamp + rewardsDuration;
        totalRewardsRemaining += reward;
        
        emit RewardAdded(reward, rewardsDuration);
    }

    /**
     * @dev Set lock period multiplier
     * @param lockPeriod Lock period in seconds
     * @param multiplier Multiplier in basis points (10000 = 1x)
     */
    function setLockPeriodMultiplier(uint256 lockPeriod, uint256 multiplier)
        external
        onlyRole(ADMIN_ROLE)
    {
        require(lockPeriod >= MIN_LOCK_PERIOD, "StakingRewards: Lock period too short");
        require(lockPeriod <= MAX_LOCK_PERIOD, "StakingRewards: Lock period too long");
        require(multiplier >= 10000, "StakingRewards: Multiplier must be at least 1x");
        require(multiplier <= 30000, "StakingRewards: Multiplier too high");
        
        _setLockPeriodMultiplier(lockPeriod, multiplier);
    }

    /**
     * @dev Internal function to set lock period multiplier
     * @param lockPeriod Lock period in seconds
     * @param multiplier Multiplier in basis points
     */
    function _setLockPeriodMultiplier(uint256 lockPeriod, uint256 multiplier) internal {
        bool exists = false;
        for (uint256 i = 0; i < availableLockPeriods.length; i++) {
            if (availableLockPeriods[i] == lockPeriod) {
                exists = true;
                break;
            }
        }
        
        if (!exists) {
            availableLockPeriods.push(lockPeriod);
        }
        
        lockPeriodMultipliers[lockPeriod] = multiplier;
        emit LockPeriodMultiplierUpdated(lockPeriod, multiplier);
    }

    /**
     * @dev Update fee controller
     * @param newFeeController New fee controller address
     */
    function updateFeeController(address newFeeController) external onlyRole(ADMIN_ROLE) {
        address oldController = address(feeController);
        feeController = IFeeController(newFeeController);
        emit FeeControllerUpdated(oldController, newFeeController);
    }

    /**
     * @dev Get user stake count
     * @param user User address
     * @return count Number of stakes
     */
    function getUserStakeCount(address user) external view returns (uint256) {
        return userStakes[user].length;
    }

    /**
     * @dev Get user stake info
     * @param user User address
     * @param stakeIndex Stake index
     * @return stakeInfo Stake information
     */
    function getUserStake(address user, uint256 stakeIndex)
        external
        view
        returns (StakeInfo memory)
    {
        require(stakeIndex < userStakes[user].length, "StakingRewards: Invalid stake index");
        return userStakes[user][stakeIndex];
    }

    /**
     * @dev Get available lock periods
     * @return periods Array of available lock periods
     */
    function getAvailableLockPeriods() external view returns (uint256[] memory) {
        return availableLockPeriods;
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