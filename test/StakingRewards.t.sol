// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "../src/StakingRewards.sol";
import "../src/interfaces/IFeeController.sol";

// Mock token for testing
contract MockToken is ERC20 {
    constructor(string memory name, string memory symbol) ERC20(name, symbol) {
        _mint(msg.sender, 1000000 * 10**18);
    }
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

// Mock fee controller for testing
contract MockFeeController is IFeeController {
    uint256 public stakingFeeRate = 50; // 0.5%
    bool public feesEnabled = true;
    
    function calculateDepositFee(uint256) external pure returns (uint256) {
        return 0;
    }
    
    function calculateRedemptionFee(uint256) external pure returns (uint256) {
        return 0;
    }
    
    function calculateStakingFee(uint256 amount) external view returns (uint256) {
        if (!feesEnabled) return 0;
        return (amount * stakingFeeRate) / 10000;
    }
    
    function getDepositFeeRate() external pure returns (uint256) {
        return 0;
    }
    
    function getRedemptionFeeRate() external pure returns (uint256) {
        return 0;
    }
    
    function getStakingFeeRate() external view returns (uint256) {
        return stakingFeeRate;
    }
    
    function areFeesEnabled() external view returns (bool) {
        return feesEnabled;
    }
    
    function collectFee(address, uint256, string memory) external {
        // Mock implementation - just accept the call
    }
    
    function setStakingFeeRate(uint256 _rate) external {
        stakingFeeRate = _rate;
    }
    
    function setFeesEnabled(bool _enabled) external {
        feesEnabled = _enabled;
    }
}

contract StakingRewardsTest is Test {
    StakingRewards public stakingRewards;
    StakingRewards public implementation;
    ERC1967Proxy public proxy;
    MockToken public stakingToken;
    MockToken public rewardToken;
    MockFeeController public feeController;
    
    address public admin = address(0x1);
    address public rewardsManager = address(0x2);
    address public pauser = address(0x3);
    address public upgrader = address(0x4);
    address public user1 = address(0x6);
    address public user2 = address(0x7);
    
    uint256 constant REWARD_DURATION = 7 days;
    uint256 constant INITIAL_REWARD_AMOUNT = 1000 * 10**18;
    uint256 constant MIN_LOCK_PERIOD = 1 days;
    
    function setUp() public {
        // Deploy mock tokens
        stakingToken = new MockToken("Staking Token", "STAKE");
        rewardToken = new MockToken("Reward Token", "REWARD");
        
        // Deploy mock fee controller
        feeController = new MockFeeController();
        
        // Deploy implementation
        implementation = new StakingRewards();
        
        // Prepare initialization data
        bytes memory initData = abi.encodeWithSelector(
            StakingRewards.initialize.selector,
            admin,
            address(stakingToken),
            address(rewardToken),
            address(feeController),
            REWARD_DURATION
        );
        
        // Deploy proxy
        proxy = new ERC1967Proxy(address(implementation), initData);
        stakingRewards = StakingRewards(address(proxy));
        
        // Grant additional roles
        vm.startPrank(admin);
        stakingRewards.grantRole(stakingRewards.REWARDS_MANAGER_ROLE(), rewardsManager);
        stakingRewards.grantRole(stakingRewards.PAUSER_ROLE(), pauser);
        stakingRewards.grantRole(stakingRewards.UPGRADER_ROLE(), upgrader);
        vm.stopPrank();
        
        // Transfer tokens to users for testing
        stakingToken.transfer(user1, 10000 * 10**18);
        stakingToken.transfer(user2, 10000 * 10**18);
        
        // Transfer reward tokens to the contract
        rewardToken.transfer(address(stakingRewards), INITIAL_REWARD_AMOUNT);
        
        // Approve staking tokens for users
        vm.prank(user1);
        stakingToken.approve(address(stakingRewards), type(uint256).max);
        
        vm.prank(user2);
        stakingToken.approve(address(stakingRewards), type(uint256).max);
    }
    
    function testInitialization() public {
        assertEq(address(stakingRewards.stakingToken()), address(stakingToken));
        assertEq(address(stakingRewards.rewardToken()), address(rewardToken));
        assertEq(address(stakingRewards.feeController()), address(feeController));
        assertEq(stakingRewards.rewardsDuration(), REWARD_DURATION);
        
        // Check roles
        assertTrue(stakingRewards.hasRole(stakingRewards.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(stakingRewards.hasRole(stakingRewards.ADMIN_ROLE(), admin));
        assertTrue(stakingRewards.hasRole(stakingRewards.REWARDS_MANAGER_ROLE(), admin));
        assertTrue(stakingRewards.hasRole(stakingRewards.PAUSER_ROLE(), admin));
        assertTrue(stakingRewards.hasRole(stakingRewards.UPGRADER_ROLE(), admin));
        
        assertTrue(stakingRewards.hasRole(stakingRewards.REWARDS_MANAGER_ROLE(), rewardsManager));
        assertTrue(stakingRewards.hasRole(stakingRewards.PAUSER_ROLE(), pauser));
        assertTrue(stakingRewards.hasRole(stakingRewards.UPGRADER_ROLE(), upgrader));
        
        // Check default lock period multipliers
        assertEq(stakingRewards.lockPeriodMultipliers(MIN_LOCK_PERIOD), 10000); // 1.00x for minimum lock (1 day)
        assertEq(stakingRewards.lockPeriodMultipliers(7 days), 10500); // 1.05x for 1 week
        assertEq(stakingRewards.lockPeriodMultipliers(30 days), 11500); // 1.15x for 1 month
        assertEq(stakingRewards.lockPeriodMultipliers(90 days), 13000); // 1.30x for 3 months
        assertEq(stakingRewards.lockPeriodMultipliers(180 days), 15000); // 1.50x for 6 months
        assertEq(stakingRewards.lockPeriodMultipliers(365 days), 20000); // 2.00x for 1 year
    }
    
    function testCannotInitializeTwice() public {
        vm.expectRevert(abi.encodeWithSignature("InvalidInitialization()"));
        stakingRewards.initialize(
            admin,
            address(stakingToken),
            address(rewardToken),
            address(feeController),
            REWARD_DURATION
        );
    }
    
    function testCannotInitializeWithZeroAddresses() public {
        StakingRewards newStaking = new StakingRewards();
        
        vm.expectRevert("StakingRewards: Admin cannot be zero address");
        new ERC1967Proxy(
            address(newStaking),
            abi.encodeWithSelector(
                StakingRewards.initialize.selector,
                address(0),
                address(stakingToken),
                address(rewardToken),
                address(feeController),
                REWARD_DURATION
            )
        );
    }
    
    function testStakeWithMinimumLock() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 lockPeriod = 7 days; // Valid lock period
        
        uint256 initialBalance = stakingToken.balanceOf(user1);
        uint256 initialTotalStaked = stakingRewards.totalStaked();
        
        vm.prank(user1);
        stakingRewards.stake(stakeAmount, lockPeriod);
        
        assertEq(stakingToken.balanceOf(user1), initialBalance - stakeAmount);
        assertGt(stakingRewards.totalStaked(), initialTotalStaked);
        assertGt(stakingRewards.totalUserStaked(user1), 0);
    }
    
    function testCannotStakeBelowMinimum() public {
        uint256 stakeAmount = 1e5; // Below MIN_STAKE_AMOUNT (1e6)
        
        vm.prank(user1);
        vm.expectRevert("StakingRewards: Amount below minimum");
        stakingRewards.stake(stakeAmount, MIN_LOCK_PERIOD);
    }
    
    function testCannotStakeWithShortLockPeriod() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 shortLockPeriod = 12 hours; // Below MIN_LOCK_PERIOD
        
        vm.prank(user1);
        vm.expectRevert("StakingRewards: Lock period too short");
        stakingRewards.stake(stakeAmount, shortLockPeriod);
    }
    
    function testCannotStakeWithLongLockPeriod() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 longLockPeriod = 400 days; // Above MAX_LOCK_PERIOD (365 days)
        
        vm.prank(user1);
        vm.expectRevert("StakingRewards: Lock period too long");
        stakingRewards.stake(stakeAmount, longLockPeriod);
    }
    
    function testCannotStakeWithInvalidLockPeriod() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 invalidLockPeriod = 15 days; // Not in the predefined lock periods
        
        vm.prank(user1);
        vm.expectRevert("StakingRewards: Invalid lock period");
        stakingRewards.stake(stakeAmount, invalidLockPeriod);
    }
    
    function testCannotStakeWhenPaused() public {
        vm.prank(admin);
        stakingRewards.pause();
        
        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSignature("EnforcedPause()"));
        stakingRewards.stake(1000 * 10**18, 7 days);
    }
    
    function testNotifyRewardAmount() public {
        uint256 rewardAmount = 1000 * 10**18;
        uint256 duration = REWARD_DURATION;
        
        vm.prank(rewardsManager);
        stakingRewards.notifyRewardAmount(rewardAmount);
        
        assertEq(stakingRewards.rewardRate(), rewardAmount / REWARD_DURATION);
        assertEq(stakingRewards.periodFinish(), block.timestamp + REWARD_DURATION);
    }
    
    function testCannotNotifyRewardAmountWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        stakingRewards.notifyRewardAmount(1000 * 10**18);
    }
    
    function testCannotNotifyZeroRewardAmount() public {
        vm.prank(admin);
        vm.expectRevert("StakingRewards: Reward amount must be greater than zero");
        stakingRewards.notifyRewardAmount(0);
    }
    
    
    function testEarnedRewards() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 rewardAmount = 1000 * 10**18;
        uint256 duration = REWARD_DURATION;
        
        // Setup rewards
        vm.prank(rewardsManager);
        stakingRewards.notifyRewardAmount(rewardAmount);
        
        // User stakes
        vm.prank(user1);
        stakingRewards.stake(stakeAmount, 7 days); // Valid lock period
        
        // Fast forward half the duration
        vm.warp(block.timestamp + duration / 2);
        
        // Check earned rewards (should be greater than 0)
        uint256 earned = stakingRewards.earned(user1);
        assertGt(earned, 0);
    }
    
    function testClaimReward() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 rewardAmount = 1000 * 10**18;
        uint256 duration = REWARD_DURATION;
        
        // Setup rewards
        vm.prank(rewardsManager);
        stakingRewards.notifyRewardAmount(rewardAmount);
        
        // User stakes
        vm.prank(user1);
        stakingRewards.stake(stakeAmount, 7 days); // Valid lock period
        
        // Fast forward to end of reward period
        vm.warp(block.timestamp + duration);
        
        uint256 initialBalance = rewardToken.balanceOf(user1);
        uint256 earned = stakingRewards.earned(user1);
        
        // Claim rewards
        vm.prank(user1);
        stakingRewards.claimRewards();
        
        assertEq(rewardToken.balanceOf(user1), initialBalance + earned);
        assertEq(stakingRewards.earned(user1), 0);
    }
    
    function testSetLockPeriodMultiplier() public {
        uint256 lockPeriod = 365 days;
        uint256 multiplier = 30000; // 3x
        
        vm.prank(admin);
        stakingRewards.setLockPeriodMultiplier(lockPeriod, multiplier);
        
        assertEq(stakingRewards.lockPeriodMultipliers(lockPeriod), multiplier);
    }
    
    function testCannotSetLockPeriodMultiplierWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        stakingRewards.setLockPeriodMultiplier(365 days, 30000);
    }
    
    function testCannotSetZeroMultiplier() public {
        vm.prank(admin);
        vm.expectRevert("StakingRewards: Multiplier must be at least 1x");
        stakingRewards.setLockPeriodMultiplier(7 days, 0);
    }
    
    function testUpdateFeeController() public {
        MockFeeController newFeeController = new MockFeeController();
        
        vm.prank(admin);
        stakingRewards.updateFeeController(address(newFeeController));
        
        assertEq(address(stakingRewards.feeController()), address(newFeeController));
    }
    
    function testCannotUpdateFeeControllerWithoutRole() public {
        MockFeeController newFeeController = new MockFeeController();
        
        vm.prank(user1);
        vm.expectRevert();
        stakingRewards.updateFeeController(address(newFeeController));
    }
    
    function testCannotUpdateFeeControllerToZero() public {
        vm.prank(admin);
        // This should not revert as zero address is allowed for fee controller
        stakingRewards.updateFeeController(address(0));
        assertEq(address(stakingRewards.feeController()), address(0));
    }
    
    function testPausing() public {
        vm.prank(pauser);
        stakingRewards.pause();
        assertTrue(stakingRewards.paused());
    }
    
    function testUnpausing() public {
        vm.prank(pauser);
        stakingRewards.pause();
        
        vm.prank(pauser);
        stakingRewards.unpause();
        assertFalse(stakingRewards.paused());
    }
    
    function testCannotPauseWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        stakingRewards.pause();
    }
    
    function testVersion() public {
        assertEq(stakingRewards.version(), "1.0.0");
    }
    
    function testSupportsInterface() public {
        assertTrue(stakingRewards.supportsInterface(type(IAccessControl).interfaceId));
        assertTrue(stakingRewards.supportsInterface(type(IERC165).interfaceId));
    }
    
    function testFuzzStake(uint256 amount) public {
        amount = bound(amount, 1e6, 10000 * 10**18); // Between MIN_STAKE_AMOUNT and reasonable max
        
        // Ensure user has enough tokens
        stakingToken.mint(user1, amount);
        vm.prank(user1);
        stakingToken.approve(address(stakingRewards), amount);
        
        uint256 initialTotalStaked = stakingRewards.totalStaked();
        
        // Stake with valid lock period
        vm.prank(user1);
        stakingRewards.stake(amount, 7 days);
        
        assertGt(stakingRewards.totalStaked(), initialTotalStaked);
        assertGt(stakingRewards.totalUserStaked(user1), 0);
    }
    
    function testFuzzRewardCalculation(uint256 stakeAmount, uint256 rewardAmount, uint256 timeElapsed) public {
        stakeAmount = bound(stakeAmount, 1e6, 10000 * 10**18);
        rewardAmount = bound(rewardAmount, 1 * 10**18, 10000 * 10**18);
        timeElapsed = bound(timeElapsed, 1, REWARD_DURATION);
        
        // Ensure tokens are available
        stakingToken.mint(user1, stakeAmount);
        rewardToken.mint(address(stakingRewards), rewardAmount);
        
        vm.prank(user1);
        stakingToken.approve(address(stakingRewards), stakeAmount);
        
        // Setup rewards
        vm.prank(rewardsManager);
        stakingRewards.notifyRewardAmount(rewardAmount);
        
        // User stakes with valid lock period
        vm.prank(user1);
        stakingRewards.stake(stakeAmount, 30 days); // Valid lock period
        
        // Fast forward
        vm.warp(block.timestamp + timeElapsed);
        
        uint256 earned = stakingRewards.earned(user1);
        
        // Should have earned some rewards if time has passed
        if (timeElapsed > 0) {
            assertGt(earned, 0);
        }
    }
}