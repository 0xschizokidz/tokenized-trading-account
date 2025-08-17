// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "../src/FeeController.sol";

// Mock token for testing
contract MockToken is ERC20 {
    constructor(string memory name, string memory symbol) ERC20(name, symbol) {
        _mint(msg.sender, 1000000 * 10**18);
    }
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract FeeControllerTest is Test {
    FeeController public feeController;
    FeeController public implementation;
    ERC1967Proxy public proxy;
    MockToken public token;
    
    address public admin = address(0x1);
    address public feeManager = address(0x2);
    address public pauser = address(0x3);
    address public upgrader = address(0x4);
    address public collector = address(0x5);
    address public feeRecipient = address(0x6);
    address public user1 = address(0x7);
    
    uint256 constant DEPOSIT_FEE_RATE = 100; // 1%
    uint256 constant REDEMPTION_FEE_RATE = 150; // 1.5%
    uint256 constant STAKING_FEE_RATE = 50; // 0.5%
    uint256 constant BASIS_POINTS = 10000;
    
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
    
    function setUp() public {
        // Deploy mock token
        token = new MockToken("Test Token", "TEST");
        
        // Deploy implementation
        implementation = new FeeController();
        
        // Prepare initialization data
        bytes memory initData = abi.encodeWithSelector(
            FeeController.initialize.selector,
            admin,
            feeRecipient,
            DEPOSIT_FEE_RATE,
            REDEMPTION_FEE_RATE,
            STAKING_FEE_RATE
        );
        
        // Deploy proxy
        proxy = new ERC1967Proxy(address(implementation), initData);
        feeController = FeeController(address(proxy));
        
        // Grant additional roles
        vm.startPrank(admin);
        feeController.grantRole(feeController.FEE_MANAGER_ROLE(), feeManager);
        feeController.grantRole(feeController.PAUSER_ROLE(), pauser);
        feeController.grantRole(feeController.UPGRADER_ROLE(), upgrader);
        feeController.grantRole(feeController.COLLECTOR_ROLE(), collector);
        vm.stopPrank();
        
        // Transfer some tokens to the fee controller for testing withdrawals
        token.transfer(address(feeController), 10000 * 10**18);
    }
    
    function testInitialization() public {
        assertEq(feeController.feeRecipient(), feeRecipient);
        assertEq(feeController.depositFeeRate(), DEPOSIT_FEE_RATE);
        assertEq(feeController.redemptionFeeRate(), REDEMPTION_FEE_RATE);
        assertEq(feeController.stakingFeeRate(), STAKING_FEE_RATE);
        assertTrue(feeController.feesEnabled());
        
        // Check roles
        assertTrue(feeController.hasRole(feeController.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(feeController.hasRole(feeController.ADMIN_ROLE(), admin));
        assertTrue(feeController.hasRole(feeController.FEE_MANAGER_ROLE(), admin));
        assertTrue(feeController.hasRole(feeController.PAUSER_ROLE(), admin));
        assertTrue(feeController.hasRole(feeController.UPGRADER_ROLE(), admin));
        assertTrue(feeController.hasRole(feeController.COLLECTOR_ROLE(), admin));
        
        assertTrue(feeController.hasRole(feeController.FEE_MANAGER_ROLE(), feeManager));
        assertTrue(feeController.hasRole(feeController.PAUSER_ROLE(), pauser));
        assertTrue(feeController.hasRole(feeController.UPGRADER_ROLE(), upgrader));
        assertTrue(feeController.hasRole(feeController.COLLECTOR_ROLE(), collector));
    }
    
    function testCannotInitializeTwice() public {
        vm.expectRevert(abi.encodeWithSignature("InvalidInitialization()"));
        feeController.initialize(
            admin,
            feeRecipient,
            DEPOSIT_FEE_RATE,
            REDEMPTION_FEE_RATE,
            STAKING_FEE_RATE
        );
    }
    
    function testCannotInitializeWithZeroAdmin() public {
        FeeController newController = new FeeController();
        
        vm.expectRevert("FeeController: Admin cannot be zero address");
        new ERC1967Proxy(
            address(newController),
            abi.encodeWithSelector(
                FeeController.initialize.selector,
                address(0),
                feeRecipient,
                DEPOSIT_FEE_RATE,
                REDEMPTION_FEE_RATE,
                STAKING_FEE_RATE
            )
        );
    }
    
    function testCannotInitializeWithZeroFeeRecipient() public {
        FeeController newController = new FeeController();
        
        vm.expectRevert("FeeController: Fee recipient cannot be zero address");
        new ERC1967Proxy(
            address(newController),
            abi.encodeWithSelector(
                FeeController.initialize.selector,
                admin,
                address(0),
                DEPOSIT_FEE_RATE,
                REDEMPTION_FEE_RATE,
                STAKING_FEE_RATE
            )
        );
    }
    
    function testCannotInitializeWithHighFeeRates() public {
        FeeController newController = new FeeController();
        
        vm.expectRevert("FeeController: Deposit fee rate too high");
        new ERC1967Proxy(
            address(newController),
            abi.encodeWithSelector(
                FeeController.initialize.selector,
                admin,
                feeRecipient,
                1001, // > MAX_FEE_RATE (1000)
                REDEMPTION_FEE_RATE,
                STAKING_FEE_RATE
            )
        );
    }
    
    function testCalculateDepositFee() public {
        uint256 amount = 1000 * 10**18;
        uint256 expectedFee = (amount * DEPOSIT_FEE_RATE) / BASIS_POINTS;
        
        uint256 fee = feeController.calculateDepositFee(amount);
        assertEq(fee, expectedFee);
    }
    
    function testCalculateDepositFeeWhenDisabled() public {
        vm.prank(admin);
        feeController.setFeesEnabled(false);
        
        uint256 amount = 1000 * 10**18;
        uint256 fee = feeController.calculateDepositFee(amount);
        assertEq(fee, 0);
    }
    
    function testCalculateRedemptionFee() public {
        uint256 amount = 1000 * 10**18;
        uint256 expectedFee = (amount * REDEMPTION_FEE_RATE) / BASIS_POINTS;
        
        uint256 fee = feeController.calculateRedemptionFee(amount);
        assertEq(fee, expectedFee);
    }
    
    function testCalculateStakingFee() public {
        uint256 amount = 1000 * 10**18;
        uint256 expectedFee = (amount * STAKING_FEE_RATE) / BASIS_POINTS;
        
        uint256 fee = feeController.calculateStakingFee(amount);
        assertEq(fee, expectedFee);
    }
    
    function testGetFeeRates() public {
        assertEq(feeController.getDepositFeeRate(), DEPOSIT_FEE_RATE);
        assertEq(feeController.getRedemptionFeeRate(), REDEMPTION_FEE_RATE);
        assertEq(feeController.getStakingFeeRate(), STAKING_FEE_RATE);
    }
    
    function testAreFeesEnabled() public {
        assertTrue(feeController.areFeesEnabled());
        
        vm.prank(admin);
        feeController.setFeesEnabled(false);
        assertFalse(feeController.areFeesEnabled());
    }
    
    function testUpdateDepositFeeRate() public {
        uint256 newRate = 200; // 2%
        
        vm.prank(feeManager);
        vm.expectEmit(true, false, false, true);
        emit FeeRateUpdated("deposit", DEPOSIT_FEE_RATE, newRate, feeManager);
        feeController.updateDepositFeeRate(newRate);
        
        assertEq(feeController.depositFeeRate(), newRate);
        assertEq(feeController.getDepositFeeRate(), newRate);
    }
    
    function testCannotUpdateDepositFeeRateWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        feeController.updateDepositFeeRate(200);
    }
    
    function testCannotUpdateDepositFeeRateAboveMax() public {
        vm.prank(feeManager);
        vm.expectRevert("FeeController: Fee rate too high");
        feeController.updateDepositFeeRate(1001); // > MAX_FEE_RATE
    }
    
    function testUpdateRedemptionFeeRate() public {
        uint256 newRate = 250; // 2.5%
        
        vm.prank(feeManager);
        vm.expectEmit(true, false, false, true);
        emit FeeRateUpdated("redemption", REDEMPTION_FEE_RATE, newRate, feeManager);
        feeController.updateRedemptionFeeRate(newRate);
        
        assertEq(feeController.redemptionFeeRate(), newRate);
    }
    
    function testUpdateStakingFeeRate() public {
        uint256 newRate = 75; // 0.75%
        
        vm.prank(feeManager);
        vm.expectEmit(true, false, false, true);
        emit FeeRateUpdated("staking", STAKING_FEE_RATE, newRate, feeManager);
        feeController.updateStakingFeeRate(newRate);
        
        assertEq(feeController.stakingFeeRate(), newRate);
    }
    
    function testUpdateFeeRecipient() public {
        address newRecipient = address(0x999);
        
        vm.prank(admin);
        vm.expectEmit(true, true, false, false);
        emit FeeRecipientUpdated(feeRecipient, newRecipient);
        feeController.updateFeeRecipient(newRecipient);
        
        assertEq(feeController.feeRecipient(), newRecipient);
    }
    
    function testCannotUpdateFeeRecipientWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        feeController.updateFeeRecipient(address(0x999));
    }
    
    function testCannotUpdateFeeRecipientToZero() public {
        vm.prank(admin);
        vm.expectRevert("FeeController: Fee recipient cannot be zero address");
        feeController.updateFeeRecipient(address(0));
    }
    
    function testSetFeesEnabled() public {
        vm.prank(admin);
        vm.expectEmit(false, false, false, true);
        emit FeesEnabledUpdated(false);
        feeController.setFeesEnabled(false);
        
        assertFalse(feeController.feesEnabled());
        
        vm.prank(admin);
        vm.expectEmit(false, false, false, true);
        emit FeesEnabledUpdated(true);
        feeController.setFeesEnabled(true);
        
        assertTrue(feeController.feesEnabled());
    }
    
    function testCannotSetFeesEnabledWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        feeController.setFeesEnabled(false);
    }
    
    function testCollectFee() public {
        uint256 amount = 100 * 10**18;
        string memory feeType = "deposit";
        
        uint256 initialTotalFees = feeController.totalFeesCollected();
        uint256 initialDepositFees = feeController.totalDepositFees();
        uint256 initialAssetFees = feeController.assetFeesCollected(address(token));
        
        vm.expectEmit(true, true, true, true);
        emit FeeCollected(address(token), amount, feeType, address(this));
        feeController.collectFee(address(token), amount, feeType);
        
        assertEq(feeController.totalFeesCollected(), initialTotalFees + amount);
        assertEq(feeController.totalDepositFees(), initialDepositFees + amount);
        assertEq(feeController.assetFeesCollected(address(token)), initialAssetFees + amount);
    }
    
    function testCollectRedemptionFee() public {
        uint256 amount = 100 * 10**18;
        string memory feeType = "redemption";
        
        uint256 initialRedemptionFees = feeController.totalRedemptionFees();
        
        feeController.collectFee(address(token), amount, feeType);
        
        assertEq(feeController.totalRedemptionFees(), initialRedemptionFees + amount);
    }
    
    function testCollectStakingFee() public {
        uint256 amount = 100 * 10**18;
        string memory feeType = "staking";
        
        uint256 initialStakingFees = feeController.totalStakingFees();
        
        feeController.collectFee(address(token), amount, feeType);
        
        assertEq(feeController.totalStakingFees(), initialStakingFees + amount);
    }
    
    function testCannotCollectZeroFee() public {
        vm.expectRevert("FeeController: Amount must be greater than zero");
        feeController.collectFee(address(token), 0, "deposit");
    }
    
    function testCannotCollectFeeWhenPaused() public {
        vm.prank(pauser);
        feeController.pause();
        
        vm.expectRevert(abi.encodeWithSignature("EnforcedPause()"));
        feeController.collectFee(address(token), 100 * 10**18, "deposit");
    }
    
    function testWithdrawFees() public {
        uint256 withdrawAmount = 1000 * 10**18;
        uint256 initialBalance = token.balanceOf(collector);
        
        vm.prank(collector);
        vm.expectEmit(true, false, false, true);
        emit FeesWithdrawn(address(token), withdrawAmount, collector);
        feeController.withdrawFees(address(token), withdrawAmount, collector);
        
        assertEq(token.balanceOf(collector), initialBalance + withdrawAmount);
    }
    
    function testCannotWithdrawFeesWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        feeController.withdrawFees(address(token), 1000 * 10**18, user1);
    }
    
    function testCannotWithdrawFeesToZeroAddress() public {
        vm.prank(collector);
        vm.expectRevert("FeeController: Cannot withdraw to zero address");
        feeController.withdrawFees(address(token), 1000 * 10**18, address(0));
    }
    
    function testCannotWithdrawZeroAmount() public {
        vm.prank(collector);
        vm.expectRevert("FeeController: Amount must be greater than zero");
        feeController.withdrawFees(address(token), 0, collector);
    }
    
    function testGetFeeStats() public {
        // Collect some fees first
        feeController.collectFee(address(token), 100 * 10**18, "deposit");
        feeController.collectFee(address(token), 150 * 10**18, "redemption");
        feeController.collectFee(address(token), 50 * 10**18, "staking");
        
        (
            uint256 totalFees,
            uint256 depositFees,
            uint256 redemptionFees,
            uint256 stakingFees
        ) = feeController.getFeeStats();
        
        assertEq(totalFees, 300 * 10**18);
        assertEq(depositFees, 100 * 10**18);
        assertEq(redemptionFees, 150 * 10**18);
        assertEq(stakingFees, 50 * 10**18);
    }
    
    function testGetAssetFeesCollected() public {
        uint256 amount = 200 * 10**18;
        feeController.collectFee(address(token), amount, "deposit");
        
        assertEq(feeController.getAssetFeesCollected(address(token)), amount);
    }
    
    function testPausing() public {
        vm.prank(pauser);
        feeController.pause();
        assertTrue(feeController.paused());
    }
    
    function testUnpausing() public {
        vm.prank(pauser);
        feeController.pause();
        
        vm.prank(pauser);
        feeController.unpause();
        assertFalse(feeController.paused());
    }
    
    function testCannotPauseWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        feeController.pause();
    }
    
    function testVersion() public {
        assertEq(feeController.version(), "1.0.0");
    }
    
    function testSupportsInterface() public {
        assertTrue(feeController.supportsInterface(type(IAccessControl).interfaceId));
        assertTrue(feeController.supportsInterface(type(IERC165).interfaceId));
    }
    
    function testFuzzCalculateDepositFee(uint256 amount) public {
        amount = bound(amount, 1, type(uint128).max);
        
        uint256 expectedFee = (amount * DEPOSIT_FEE_RATE) / BASIS_POINTS;
        uint256 fee = feeController.calculateDepositFee(amount);
        
        assertEq(fee, expectedFee);
    }
    
    function testFuzzCalculateRedemptionFee(uint256 amount) public {
        amount = bound(amount, 1, type(uint128).max);
        
        uint256 expectedFee = (amount * REDEMPTION_FEE_RATE) / BASIS_POINTS;
        uint256 fee = feeController.calculateRedemptionFee(amount);
        
        assertEq(fee, expectedFee);
    }
    
    function testFuzzCalculateStakingFee(uint256 amount) public {
        amount = bound(amount, 1, type(uint128).max);
        
        uint256 expectedFee = (amount * STAKING_FEE_RATE) / BASIS_POINTS;
        uint256 fee = feeController.calculateStakingFee(amount);
        
        assertEq(fee, expectedFee);
    }
    
    function testFuzzUpdateFeeRates(uint256 depositRate, uint256 redemptionRate, uint256 stakingRate) public {
        depositRate = bound(depositRate, 0, 1000);
        redemptionRate = bound(redemptionRate, 0, 1000);
        stakingRate = bound(stakingRate, 0, 1000);
        
        vm.startPrank(feeManager);
        feeController.updateDepositFeeRate(depositRate);
        feeController.updateRedemptionFeeRate(redemptionRate);
        feeController.updateStakingFeeRate(stakingRate);
        vm.stopPrank();
        
        assertEq(feeController.getDepositFeeRate(), depositRate);
        assertEq(feeController.getRedemptionFeeRate(), redemptionRate);
        assertEq(feeController.getStakingFeeRate(), stakingRate);
    }
}