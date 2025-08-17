// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "../src/Vault.sol";
import "../src/FeeController.sol";
import "../src/AccountToken.sol";
import "../src/interfaces/IFeeController.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

// Mock USDC token for testing
contract MockUSDC is ERC20 {
    constructor() ERC20("USD Coin", "USDC") {
        _mint(msg.sender, 1000000 * 10**6); // 1M USDC with 6 decimals
    }
    
    function decimals() public pure override returns (uint8) {
        return 6;
    }
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract VaultTest is Test {
    Vault public vault;
    Vault public vaultImplementation;
    
    // Events to match Vault contract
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
    FeeController public feeController;
    FeeController public feeImplementation;
    AccountToken public accountToken;
    AccountToken public tokenImplementation;
    MockUSDC public usdc;
    
    ERC1967Proxy public vaultProxy;
    ERC1967Proxy public feeProxy;
    ERC1967Proxy public tokenProxy;
    
    address public admin = address(0x1);
    address public manager = address(0x2);
    address public pauser = address(0x3);
    address public upgrader = address(0x4);
    address public user1 = address(0x5);
    address public user2 = address(0x6);
    address public feeRecipient = address(0x7);
    
    uint256 constant INITIAL_USDC_SUPPLY = 1000000 * 10**6; // 1M USDC
    
    uint256 constant DEPOSIT_FEE_RATE = 100; // 1%
    uint256 constant REDEMPTION_FEE_RATE = 150; // 1.5%
    
    event Deposit(address indexed user, uint256 assets, uint256 shares);
    event Redeem(address indexed user, uint256 shares, uint256 assets);
    event FeeControllerUpdated(address indexed oldController, address indexed newController);
    
    function setUp() public {
        // Deploy USDC mock
        usdc = new MockUSDC();
        console.log("USDC deployed at:", address(usdc));
        
        // Deploy AccountToken with proxy
        tokenImplementation = new AccountToken();
        bytes memory tokenInitData = abi.encodeWithSelector(
            AccountToken.initialize.selector,
            "Account Token",
            "ACCT",
            admin
        );
        tokenProxy = new ERC1967Proxy(address(tokenImplementation), tokenInitData);
        accountToken = AccountToken(address(tokenProxy));
        console.log("AccountToken deployed at:", address(accountToken));
        
        // Deploy FeeController with proxy
        feeImplementation = new FeeController();
        bytes memory feeInitData = abi.encodeWithSelector(
            FeeController.initialize.selector,
            admin,
            feeRecipient,
            DEPOSIT_FEE_RATE,
            REDEMPTION_FEE_RATE,
            0 // No staking fee for vault tests
        );
        feeProxy = new ERC1967Proxy(address(feeImplementation), feeInitData);
        feeController = FeeController(address(feeProxy));
        console.log("FeeController deployed at:", address(feeController));
        
        // Deploy Vault with proxy
        vaultImplementation = new Vault();
        bytes memory vaultInitData = abi.encodeWithSelector(
            Vault.initialize.selector,
            address(accountToken),
            address(usdc),
            address(feeController),
            admin,
            100 * 10**6, // minimum deposit
            100 * 10**6  // minimum redemption
        );
        vaultProxy = new ERC1967Proxy(address(vaultImplementation), vaultInitData);
        vault = Vault(address(vaultProxy));
        console.log("Vault deployed at:", address(vault));
        
        // Grant roles
        vm.startPrank(admin);
        vault.grantRole(vault.MANAGER_ROLE(), manager);
        vault.grantRole(vault.PAUSER_ROLE(), pauser);
        vault.grantRole(vault.UPGRADER_ROLE(), upgrader);
        
        // Grant minter role to vault for account tokens
        accountToken.grantRole(accountToken.MINTER_ROLE(), address(vault));
        vm.stopPrank();
        
        // Distribute USDC to users
        usdc.transfer(user1, 10000 * 10**6); // 10k USDC
        usdc.transfer(user2, 10000 * 10**6); // 10k USDC
        
        // Users approve vault to spend their USDC
        vm.prank(user1);
        usdc.approve(address(vault), type(uint256).max);
        
        vm.prank(user2);
        usdc.approve(address(vault), type(uint256).max);
        
        console.log("Setup completed successfully");
    }
    
    function testInitialization() public {
        assertEq(address(vault.underlyingAsset()), address(usdc));
        assertEq(address(vault.accountToken()), address(accountToken));
        assertEq(address(vault.feeController()), address(feeController));
        
        // Check roles
        assertTrue(vault.hasRole(vault.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(vault.hasRole(vault.ADMIN_ROLE(), admin));
        assertTrue(vault.hasRole(vault.MANAGER_ROLE(), manager));
        assertTrue(vault.hasRole(vault.PAUSER_ROLE(), pauser));
        assertTrue(vault.hasRole(vault.UPGRADER_ROLE(), upgrader));
    }
    
    function testCannotInitializeTwice() public {
        vm.expectRevert(abi.encodeWithSignature("InvalidInitialization()"));
        vault.initialize(address(accountToken), address(usdc), address(feeController), admin, 100 * 10**6, 100 * 10**6);
    }
    
    function testCannotInitializeWithZeroAddresses() public {
        Vault newVault = new Vault();
        
        // Test zero account token
        vm.expectRevert("Vault: AccountToken cannot be zero address");
        new ERC1967Proxy(
            address(newVault),
            abi.encodeWithSelector(
                Vault.initialize.selector,
                address(0),
                address(usdc),
                address(feeController),
                admin,
                100 * 10**6,
                100 * 10**6
            )
        );
        
        // Test zero admin
        newVault = new Vault();
        vm.expectRevert("Vault: Admin cannot be zero address");
        new ERC1967Proxy(
            address(newVault),
            abi.encodeWithSelector(
                Vault.initialize.selector,
                address(accountToken),
                address(usdc),
                address(feeController),
                address(0),
                100 * 10**6,
                100 * 10**6
            )
        );
        
        // Test zero underlying asset
        newVault = new Vault();
        vm.expectRevert("Vault: Underlying asset cannot be zero address");
        new ERC1967Proxy(
            address(newVault),
            abi.encodeWithSelector(
                Vault.initialize.selector,
                address(accountToken),
                address(0),
                address(feeController),
                admin,
                100 * 10**6,
                100 * 10**6
            )
        );
        
        // Test zero fee controller
        newVault = new Vault();
        vm.expectRevert("Vault: Fee controller cannot be zero address");
        new ERC1967Proxy(
            address(newVault),
            abi.encodeWithSelector(
                Vault.initialize.selector,
                address(accountToken),
                address(usdc),
                address(0),
                admin,
                100 * 10**6,
                100 * 10**6
            )
        );
    }
    
    function testDeposit() public {
        uint256 depositAmount = 1000 * 10**6; // 1000 USDC
        uint256 expectedFee = (depositAmount * DEPOSIT_FEE_RATE) / 10000;
        uint256 expectedShares = depositAmount - expectedFee;
        
        uint256 initialUsdcBalance = usdc.balanceOf(user1);
        uint256 initialTokenBalance = accountToken.balanceOf(user1);
        
        vm.prank(user1);
        vm.expectEmit(true, false, false, true);
        emit Deposit(user1, depositAmount, expectedShares, expectedFee, block.timestamp);
        uint256 shares = vault.deposit(depositAmount);
        
        assertEq(shares, expectedShares);
        assertEq(usdc.balanceOf(user1), initialUsdcBalance - depositAmount);
        assertEq(accountToken.balanceOf(user1), initialTokenBalance + expectedShares);
        assertEq(usdc.balanceOf(address(vault)), depositAmount - expectedFee);
        assertEq(usdc.balanceOf(address(feeController)), expectedFee);
    }
    
    function testDepositWithoutFees() public {
        // Disable fees
        vm.prank(admin);
        feeController.setFeesEnabled(false);
        
        uint256 depositAmount = 1000 * 10**6; // 1000 USDC
        uint256 expectedShares = depositAmount; // No fees
        
        uint256 initialUsdcBalance = usdc.balanceOf(user1);
        uint256 initialTokenBalance = accountToken.balanceOf(user1);
        
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        assertEq(shares, expectedShares);
        assertEq(usdc.balanceOf(user1), initialUsdcBalance - depositAmount);
        assertEq(accountToken.balanceOf(user1), initialTokenBalance + expectedShares);
        assertEq(usdc.balanceOf(address(vault)), depositAmount);
        assertEq(usdc.balanceOf(address(feeController)), 0);
    }
    
    function testCannotDepositZeroAmount() public {
        vm.prank(user1);
        vm.expectRevert("Vault: Amount below minimum deposit");
        vault.deposit(0);
    }
    
    function testCannotDepositToZeroAddress() public {
        uint256 depositAmount = 1000 * 10**6;
        
        vm.expectRevert();
        vm.prank(address(0));
        vault.deposit(depositAmount);
    }
    
    function testCannotDepositWhenPaused() public {
        uint256 depositAmount = 1000 * 10**6;
        
        vm.prank(pauser);
        vault.pause();
        
        vm.prank(user1);
        vm.expectRevert();
        vault.deposit(depositAmount);
    }
    
    function testRedeem() public {
        // First deposit
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        // Then redeem
        uint256 redeemShares = shares / 2;
        uint256 expectedAssets = redeemShares; // 1:1 ratio initially
        uint256 expectedFee = (expectedAssets * REDEMPTION_FEE_RATE) / 10000;
        uint256 expectedAssetsAfterFee = expectedAssets - expectedFee;
        
        uint256 initialUsdcBalance = usdc.balanceOf(user1);
        uint256 initialTokenBalance = accountToken.balanceOf(user1);
        
        vm.prank(user1);
        vm.expectEmit(true, false, false, true);
        emit Redemption(user1, redeemShares, expectedAssets, expectedFee, block.timestamp);
        uint256 assets = vault.redeem(redeemShares);
        
        assertEq(assets, expectedAssetsAfterFee);
        assertEq(usdc.balanceOf(user1), initialUsdcBalance + assets);
        assertEq(accountToken.balanceOf(user1), initialTokenBalance - redeemShares);
    }
    
    function testRedeemWithoutFees() public {
        // First deposit
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        // Disable fees
        vm.prank(admin);
        feeController.setFeesEnabled(false);
        
        // Then redeem
        uint256 redeemShares = shares / 2;
        uint256 expectedAssets = redeemShares; // No fees
        
        uint256 initialUsdcBalance = usdc.balanceOf(user1);
        uint256 initialTokenBalance = accountToken.balanceOf(user1);
        
        vm.prank(user1);
        uint256 assets = vault.redeem(redeemShares);
        
        assertEq(assets, expectedAssets);
        assertEq(usdc.balanceOf(user1), initialUsdcBalance + expectedAssets);
        assertEq(accountToken.balanceOf(user1), initialTokenBalance - redeemShares);
    }
    
    function testCannotRedeemZeroShares() public {
        vm.prank(user1);
        vm.expectRevert("Vault: Amount below minimum redemption");
        vault.redeem(0);
    }
    
    function testCannotRedeemToZeroAddress() public {
        // First deposit
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        vm.expectRevert("Vault: Insufficient token balance");
        vm.prank(address(0));
        vault.redeem(shares);
    }
    
    function testCannotRedeemMoreThanBalance() public {
        // First deposit
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        vm.prank(user1);
        vm.expectRevert("Vault: Insufficient token balance");
        vault.redeem(shares + 1);
    }
    
    function testCannotRedeemWhenPaused() public {
        // First deposit
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        vm.prank(pauser);
        vault.pause();
        
        vm.prank(user1);
        vm.expectRevert();
        vault.redeem(shares);
    }
    
    function testRedeemFromDifferentOwner() public {
        // User1 deposits
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        // User2 tries to redeem user1's tokens (should fail)
        uint256 redeemShares = shares / 2;
        
        vm.prank(user2);
        vm.expectRevert("Vault: Insufficient token balance");
        vault.redeem(redeemShares);
    }
    
    function testUpdateFeeController() public {
        // Deploy new fee controller
        FeeController newFeeController = new FeeController();
        ERC1967Proxy newFeeProxy = new ERC1967Proxy(
            address(newFeeController),
            abi.encodeWithSelector(
                FeeController.initialize.selector,
                admin,
                feeRecipient,
                200, // 2% deposit fee
                250, // 2.5% redemption fee
                0
            )
        );
        
        vm.prank(admin);
        vm.expectEmit(true, true, false, false);
        emit FeeControllerUpdated(address(feeController), address(newFeeProxy));
        vault.updateFeeController(address(newFeeProxy));
        
        assertEq(address(vault.feeController()), address(newFeeProxy));
    }
    
    function testCannotUpdateFeeControllerWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        vault.updateFeeController(address(0x123));
    }
    
    function testEmergencyWithdraw() public {
        // First deposit some assets
        uint256 depositAmount = 1000 * 10**6;
        vm.prank(user1);
        vault.deposit(depositAmount);
        
        uint256 withdrawAmount = 500 * 10**6;
        uint256 initialBalance = usdc.balanceOf(admin);
        
        vm.prank(admin);
        vault.emergencyWithdraw(address(usdc), withdrawAmount, admin);
        
        assertEq(usdc.balanceOf(admin), initialBalance + withdrawAmount);
    }
    
    function testCannotEmergencyWithdrawWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        vault.emergencyWithdraw(address(usdc), 100, user1);
    }
    
    function testCannotEmergencyWithdrawToZeroAddress() public {
        vm.prank(admin);
        vm.expectRevert("Vault: Cannot withdraw to zero address");
        vault.emergencyWithdraw(address(usdc), 100, address(0));
    }
    
    function testPausing() public {
        vm.prank(pauser);
        vault.pause();
        assertTrue(vault.paused());
    }
    
    function testUnpausing() public {
        vm.prank(pauser);
        vault.pause();
        
        vm.prank(pauser);
        vault.unpause();
        assertFalse(vault.paused());
    }
    
    function testCannotPauseWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        vault.pause();
    }
    
    function testVersion() public {
        assertEq(vault.version(), "1.0.0");
    }
    
    function testSupportsInterface() public {
        assertTrue(vault.supportsInterface(type(IAccessControl).interfaceId));
        assertTrue(vault.supportsInterface(type(IERC165).interfaceId));
    }
    
    function testFuzzDeposit(uint256 amount) public {
        // Bound amount to reasonable values (above minimum deposit)
        amount = bound(amount, 100 * 10**6, 10000 * 10**6); // 100 to 10k USDC
        
        // Ensure user has enough balance
        usdc.mint(user1, amount);
        vm.prank(user1);
        usdc.approve(address(vault), amount);
        
        uint256 expectedFee = (amount * DEPOSIT_FEE_RATE) / 10000;
        uint256 expectedShares = amount - expectedFee;
        
        vm.prank(user1);
        uint256 shares = vault.deposit(amount);
        
        assertEq(shares, expectedShares);
        assertEq(accountToken.balanceOf(user1), expectedShares);
    }
    
    function testFuzzRedeem(uint256 depositAmount, uint256 redeemRatio) public {
        // Bound amounts (above minimum deposit)
        depositAmount = bound(depositAmount, 100 * 10**6, 10000 * 10**6);
        redeemRatio = bound(redeemRatio, 10, 100); // 10-100% to ensure meaningful redemption
        
        // Ensure user has enough balance
        usdc.mint(user1, depositAmount);
        vm.prank(user1);
        usdc.approve(address(vault), depositAmount);
        
        // Deposit
        vm.prank(user1);
        uint256 shares = vault.deposit(depositAmount);
        
        // Redeem a portion (ensure above minimum redemption)
        uint256 redeemShares = (shares * redeemRatio) / 100;
        
        // Skip test if redeem amount would be below minimum
        vm.assume(redeemShares >= 100 * 10**6);
        
        uint256 initialBalance = usdc.balanceOf(user1);
        
        vm.prank(user1);
        uint256 assets = vault.redeem(redeemShares);
        
        assertGt(assets, 0);
        assertGt(usdc.balanceOf(user1), initialBalance);
        assertEq(accountToken.balanceOf(user1), shares - redeemShares);
    }
}