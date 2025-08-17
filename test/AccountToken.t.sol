// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import "../src/AccountToken.sol";

contract AccountTokenTest is Test {
    AccountToken public accountToken;
    AccountToken public implementation;
    ERC1967Proxy public proxy;
    
    address public admin = address(0x1);
    address public minter = address(0x2);
    address public pauser = address(0x3);
    address public upgrader = address(0x4);
    address public user1 = address(0x5);
    address public user2 = address(0x6);
    
    string constant NAME = "Account Token";
    string constant SYMBOL = "ACCT";
    uint8 constant DECIMALS = 18;
    uint256 constant INITIAL_SUPPLY = 1000000 * 10**DECIMALS;
    
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Paused(address account);
    event Unpaused(address account);
    event RoleGranted(bytes32 indexed role, address indexed account, address indexed sender);
    
    function setUp() public {
        // Deploy implementation
        implementation = new AccountToken();
        
        // Prepare initialization data
        bytes memory initData = abi.encodeWithSelector(
            AccountToken.initialize.selector,
            NAME,
            SYMBOL,
            admin
        );
        
        // Deploy proxy
        proxy = new ERC1967Proxy(address(implementation), initData);
        accountToken = AccountToken(address(proxy));
        
        // Grant roles
        vm.startPrank(admin);
        accountToken.grantRole(accountToken.MINTER_ROLE(), minter);
        accountToken.grantRole(accountToken.PAUSER_ROLE(), pauser);
        accountToken.grantRole(accountToken.UPGRADER_ROLE(), upgrader);
        vm.stopPrank();
    }
    
    function testInitialization() public {
        assertEq(accountToken.name(), NAME);
        assertEq(accountToken.symbol(), SYMBOL);
        assertEq(accountToken.decimals(), DECIMALS);
        assertEq(accountToken.totalSupply(), INITIAL_SUPPLY);
        assertEq(accountToken.balanceOf(admin), INITIAL_SUPPLY);
        
        // Check roles
        assertTrue(accountToken.hasRole(accountToken.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(accountToken.hasRole(accountToken.MINTER_ROLE(), minter));
        assertTrue(accountToken.hasRole(accountToken.PAUSER_ROLE(), pauser));
        assertTrue(accountToken.hasRole(accountToken.UPGRADER_ROLE(), upgrader));
    }
    
    function testCannotInitializeTwice() public {
        vm.expectRevert(abi.encodeWithSignature("InvalidInitialization()"));
        accountToken.initialize(NAME, SYMBOL, admin);
    }
    
    function testCannotInitializeWithZeroAdmin() public {
        AccountToken newToken = new AccountToken();
        
        vm.expectRevert("AccountToken: admin cannot be zero address");
        new ERC1967Proxy(
            address(newToken),
            abi.encodeWithSelector(
                AccountToken.initialize.selector,
                NAME,
                SYMBOL,
                address(0)
            )
        );
    }
    
    function testMinting() public {
        uint256 mintAmount = 1000 * 10**DECIMALS;
        uint256 initialBalance = accountToken.balanceOf(user1);
        uint256 initialSupply = accountToken.totalSupply();
        
        vm.prank(minter);
        vm.expectEmit(true, true, false, true);
        emit Transfer(address(0), user1, mintAmount);
        accountToken.mint(user1, mintAmount);
        
        assertEq(accountToken.balanceOf(user1), initialBalance + mintAmount);
        assertEq(accountToken.totalSupply(), initialSupply + mintAmount);
    }
    
    function testCannotMintWithoutRole() public {
        uint256 mintAmount = 1000 * 10**DECIMALS;
        
        vm.prank(user1);
        vm.expectRevert();
        accountToken.mint(user1, mintAmount);
    }
    
    function testCannotMintToZeroAddress() public {
        uint256 mintAmount = 1000 * 10**DECIMALS;
        
        vm.prank(minter);
        vm.expectRevert("AccountToken: cannot mint to zero address");
        accountToken.mint(address(0), mintAmount);
    }
    
    function testBurning() public {
        uint256 burnAmount = 1000 * 10**DECIMALS;
        
        // First mint some tokens to user1
        vm.prank(minter);
        accountToken.mint(user1, burnAmount);
        
        uint256 initialBalance = accountToken.balanceOf(user1);
        uint256 initialSupply = accountToken.totalSupply();
        
        vm.prank(minter);
        accountToken.burn(user1, burnAmount);
        
        assertEq(accountToken.balanceOf(user1), initialBalance - burnAmount);
        assertEq(accountToken.totalSupply(), initialSupply - burnAmount);
    }
    
    function testBurnFrom() public {
        uint256 burnAmount = 1000 * 10**DECIMALS;
        
        // First mint some tokens to user1
        vm.prank(minter);
        accountToken.mint(user1, burnAmount);
        
        uint256 initialBalance = accountToken.balanceOf(user1);
        uint256 initialSupply = accountToken.totalSupply();
        
        // Admin can burn from any address with appropriate role
        vm.prank(admin);
        vm.expectEmit(true, true, false, true);
        emit Transfer(user1, address(0), burnAmount);
        accountToken.burn(user1, burnAmount);
        
        assertEq(accountToken.balanceOf(user1), initialBalance - burnAmount);
        assertEq(accountToken.totalSupply(), initialSupply - burnAmount);
    }
    
    function testCannotBurnMoreThanBalance() public {
        uint256 burnAmount = 1000 * 10**DECIMALS;
        
        vm.prank(user1);
        vm.expectRevert();
        accountToken.burn(user1, burnAmount);
    }
    
    function testCannotBurnWithoutRole() public {
        uint256 burnAmount = 100 * 10**18;
        
        vm.prank(user1);
        vm.expectRevert();
        accountToken.burn(user1, burnAmount);
    }
    
    function testCannotBurnZeroAmount() public {
        vm.prank(admin);
        vm.expectRevert("AccountToken: amount must be greater than zero");
        accountToken.burn(admin, 0);
    }
    
    function testPausing() public {
        vm.prank(pauser);
        vm.expectEmit(false, false, false, true);
        emit Paused(pauser);
        accountToken.pause();
        
        assertTrue(accountToken.paused());
    }
    
    function testCannotPauseWithoutRole() public {
        vm.prank(user1);
        vm.expectRevert();
        accountToken.pause();
    }
    
    function testUnpausing() public {
        // First pause
        vm.prank(pauser);
        accountToken.pause();
        
        // Then unpause
        vm.prank(pauser);
        vm.expectEmit(false, false, false, true);
        emit Unpaused(pauser);
        accountToken.unpause();
        
        assertFalse(accountToken.paused());
    }
    
    function testCannotTransferWhenPaused() public {
        uint256 transferAmount = 1000 * 10**DECIMALS;
        
        // Pause the contract
        vm.prank(pauser);
        accountToken.pause();
        
        // Try to transfer
        vm.prank(admin);
        vm.expectRevert(abi.encodeWithSignature("EnforcedPause()"));
        accountToken.transfer(user1, transferAmount);
    }
    
    function testCannotMintWhenPaused() public {
        uint256 mintAmount = 1000 * 10**DECIMALS;
        
        // Pause the contract
        vm.prank(pauser);
        accountToken.pause();
        
        // Try to mint
        vm.prank(minter);
        vm.expectRevert(abi.encodeWithSignature("EnforcedPause()"));
        accountToken.mint(user1, mintAmount);
    }
    
    function testTransfer() public {
        uint256 transferAmount = 1000 * 10**DECIMALS;
        
        uint256 adminInitialBalance = accountToken.balanceOf(admin);
        uint256 user1InitialBalance = accountToken.balanceOf(user1);
        
        vm.prank(admin);
        vm.expectEmit(true, true, false, true);
        emit Transfer(admin, user1, transferAmount);
        bool success = accountToken.transfer(user1, transferAmount);
        
        assertTrue(success);
        assertEq(accountToken.balanceOf(admin), adminInitialBalance - transferAmount);
        assertEq(accountToken.balanceOf(user1), user1InitialBalance + transferAmount);
    }
    
    function testApproveAndTransferFrom() public {
        uint256 approveAmount = 1000 * 10**DECIMALS;
        uint256 transferAmount = 500 * 10**DECIMALS;
        
        // Admin approves user2 to spend tokens
        vm.prank(admin);
        vm.expectEmit(true, true, false, true);
        emit Approval(admin, user2, approveAmount);
        bool success = accountToken.approve(user2, approveAmount);
        assertTrue(success);
        assertEq(accountToken.allowance(admin, user2), approveAmount);
        
        // User2 transfers from admin to user1
        uint256 adminInitialBalance = accountToken.balanceOf(admin);
        uint256 user1InitialBalance = accountToken.balanceOf(user1);
        
        vm.prank(user2);
        vm.expectEmit(true, true, false, true);
        emit Transfer(admin, user1, transferAmount);
        success = accountToken.transferFrom(admin, user1, transferAmount);
        
        assertTrue(success);
        assertEq(accountToken.balanceOf(admin), adminInitialBalance - transferAmount);
        assertEq(accountToken.balanceOf(user1), user1InitialBalance + transferAmount);
        assertEq(accountToken.allowance(admin, user2), approveAmount - transferAmount);
    }
    
    function testCannotTransferMoreThanBalance() public {
        uint256 transferAmount = INITIAL_SUPPLY + 1;
        
        vm.prank(admin);
        vm.expectRevert();
        accountToken.transfer(user1, transferAmount);
    }
    
    function testCannotTransferFromMoreThanAllowance() public {
        uint256 approveAmount = 1000 * 10**DECIMALS;
        uint256 transferAmount = 1500 * 10**DECIMALS;
        
        vm.prank(admin);
        accountToken.approve(user2, approveAmount);
        
        vm.prank(user2);
        vm.expectRevert();
        accountToken.transferFrom(admin, user1, transferAmount);
    }
    
    function testPermitFunctionality() public {
        uint256 permitAmount = 1000 * 10**DECIMALS;
        uint256 deadline = block.timestamp + 1 hours;
        
        // Create permit signature
        uint256 privateKey = 0xA11CE;
        address owner = vm.addr(privateKey);
        
        // Mint tokens to owner
        vm.prank(minter);
        accountToken.mint(owner, permitAmount);
        
        // Get domain separator and nonce
        bytes32 domainSeparator = accountToken.DOMAIN_SEPARATOR();
        uint256 nonce = accountToken.nonces(owner);
        
        // Create permit hash
        bytes32 structHash = keccak256(
            abi.encode(
                keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"),
                owner,
                user1,
                permitAmount,
                nonce,
                deadline
            )
        );
        
        bytes32 hash = keccak256(
            abi.encodePacked("\x19\x01", domainSeparator, structHash)
        );
        
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, hash);
        
        // Execute permit
        accountToken.permit(owner, user1, permitAmount, deadline, v, r, s);
        
        // Check allowance
        assertEq(accountToken.allowance(owner, user1), permitAmount);
        assertEq(accountToken.nonces(owner), nonce + 1);
    }
    
    function testCannotUseExpiredPermit() public {
        uint256 permitAmount = 1000 * 10**DECIMALS;
        uint256 deadline = block.timestamp - 1; // Expired
        
        uint256 privateKey = 0xA11CE;
        address owner = vm.addr(privateKey);
        
        bytes32 domainSeparator = accountToken.DOMAIN_SEPARATOR();
        uint256 nonce = accountToken.nonces(owner);
        
        bytes32 structHash = keccak256(
            abi.encode(
                keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"),
                owner,
                user1,
                permitAmount,
                nonce,
                deadline
            )
        );
        
        bytes32 hash = keccak256(
            abi.encodePacked("\x19\x01", domainSeparator, structHash)
        );
        
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, hash);
        
        vm.expectRevert();
        accountToken.permit(owner, user1, permitAmount, deadline, v, r, s);
    }
    
    function testVersion() public {
        assertEq(accountToken.version(), "1.0.0");
    }
    
    function testSupportsInterface() public {
        // Test AccessControl interface
        assertTrue(accountToken.supportsInterface(type(IAccessControl).interfaceId));
        
        // Test ERC165 interface
        assertTrue(accountToken.supportsInterface(type(IERC165).interfaceId));
    }
    
    function testFuzzTransfer(uint256 amount) public {
        // Bound the amount to reasonable values
        amount = bound(amount, 1, INITIAL_SUPPLY);
        
        uint256 adminInitialBalance = accountToken.balanceOf(admin);
        uint256 user1InitialBalance = accountToken.balanceOf(user1);
        
        vm.prank(admin);
        bool success = accountToken.transfer(user1, amount);
        
        assertTrue(success);
        assertEq(accountToken.balanceOf(admin), adminInitialBalance - amount);
        assertEq(accountToken.balanceOf(user1), user1InitialBalance + amount);
    }
    
    function testFuzzMint(uint256 amount) public {
        // Bound the amount to reasonable values
        amount = bound(amount, 1, type(uint128).max);
        
        uint256 initialBalance = accountToken.balanceOf(user1);
        uint256 initialSupply = accountToken.totalSupply();
        
        vm.prank(minter);
        accountToken.mint(user1, amount);
        
        assertEq(accountToken.balanceOf(user1), initialBalance + amount);
        assertEq(accountToken.totalSupply(), initialSupply + amount);
    }
}