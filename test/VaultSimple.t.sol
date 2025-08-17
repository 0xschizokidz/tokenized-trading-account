// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

// Simple mock contracts for testing without upgradeable pattern
contract SimpleMockUSDC is ERC20 {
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

contract SimpleAccountToken is ERC20 {
    constructor() ERC20("Account Token", "ACCT") {}
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
    
    function burn(address from, uint256 amount) external {
        _burn(from, amount);
    }
}

contract SimpleFeeController {
    uint256 public depositFeeRate = 100; // 1%
    uint256 public redemptionFeeRate = 150; // 1.5%
    
    function calculateDepositFee(uint256 amount) external view returns (uint256) {
        return (amount * depositFeeRate) / 10000;
    }
    
    function calculateRedemptionFee(uint256 amount) external view returns (uint256) {
        return (amount * redemptionFeeRate) / 10000;
    }
}

contract SimpleVault {
    SimpleAccountToken public accountToken;
    SimpleMockUSDC public underlyingAsset;
    SimpleFeeController public feeController;
    uint256 public minimumDeposit;
    uint256 public minimumRedemption;
    
    constructor(
        address _accountToken,
        address _underlyingAsset,
        address _feeController,
        uint256 _minimumDeposit,
        uint256 _minimumRedemption
    ) {
        accountToken = SimpleAccountToken(_accountToken);
        underlyingAsset = SimpleMockUSDC(_underlyingAsset);
        feeController = SimpleFeeController(_feeController);
        minimumDeposit = _minimumDeposit;
        minimumRedemption = _minimumRedemption;
    }
    
    function deposit(uint256 amount) external returns (uint256 tokenAmount) {
        require(amount >= minimumDeposit, "Amount below minimum deposit");
        require(amount > 0, "Amount must be greater than zero");

        // Calculate fee
        uint256 depositFee = feeController.calculateDepositFee(amount);
        uint256 netAmount = amount - depositFee;
        
        // Calculate token amount to mint (1:1 ratio)
        tokenAmount = netAmount;
        
        // Transfer underlying asset from user
        underlyingAsset.transferFrom(msg.sender, address(this), amount);
        
        // Mint account tokens to user
        accountToken.mint(msg.sender, tokenAmount);
    }
}

contract VaultSimpleTest is Test {
    SimpleVault public vault;
    SimpleFeeController public feeController;
    SimpleAccountToken public accountToken;
    SimpleMockUSDC public usdc;
    
    address public admin = address(0x1);
    address public user1 = address(0x2);
    address public user2 = address(0x3);
    
    function setUp() public {
        // Deploy contracts
        usdc = new SimpleMockUSDC();
        console.log("USDC deployed at:", address(usdc));
        
        accountToken = new SimpleAccountToken();
        console.log("AccountToken deployed at:", address(accountToken));
        
        feeController = new SimpleFeeController();
        console.log("FeeController deployed at:", address(feeController));
        
        vault = new SimpleVault(
            address(accountToken),
            address(usdc),
            address(feeController),
            100 * 10**6, // minimum deposit
            100 * 10**6  // minimum redemption
        );
        console.log("Vault deployed at:", address(vault));
        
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
    
    function testInitialization() public view {
        assertEq(address(vault.accountToken()), address(accountToken));
        assertEq(address(vault.underlyingAsset()), address(usdc));
        assertEq(address(vault.feeController()), address(feeController));
        assertEq(vault.minimumDeposit(), 100 * 10**6);
        assertEq(vault.minimumRedemption(), 100 * 10**6);
    }
    
    function testDeposit() public {
        uint256 depositAmount = 1000 * 10**6; // 1000 USDC
        uint256 expectedFee = feeController.calculateDepositFee(depositAmount);
        uint256 expectedTokens = depositAmount - expectedFee;
        
        vm.prank(user1);
        uint256 tokenAmount = vault.deposit(depositAmount);
        
        assertEq(tokenAmount, expectedTokens);
        assertEq(accountToken.balanceOf(user1), expectedTokens);
        assertEq(usdc.balanceOf(address(vault)), depositAmount);
    }
}