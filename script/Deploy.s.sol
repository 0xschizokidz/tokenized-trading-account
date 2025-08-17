// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import {Script, console} from "forge-std/Script.sol";
import {AccountToken} from "../src/AccountToken.sol";
import {FeeController} from "../src/FeeController.sol";
import {Vault} from "../src/Vault.sol";
import {StakingRewards} from "../src/StakingRewards.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract DeployScript is Script {
    // Deployment addresses will be stored here
    address public accountTokenProxy;
    address public feeControllerProxy;
    address public vaultProxy;
    address public stakingRewardsProxy;
    
    // Implementation addresses
    address public accountTokenImpl;
    address public feeControllerImpl;
    address public vaultImpl;
    address public stakingRewardsImpl;
    
    function run() external {
        // Use the first Anvil account private key
        uint256 deployerPrivateKey = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
        address deployer = vm.addr(deployerPrivateKey);
        
        vm.startBroadcast(deployerPrivateKey);
        
        console.log("Deploying contracts with account:", deployer);
        console.log("Account balance:", deployer.balance);
        
        // Deploy implementations
        deployImplementations();
        
        // Deploy proxies with initialization
        deployProxies(deployer);
        
        // Configure contracts
        configureContracts(deployer);
        
        vm.stopBroadcast();
        
        // Log deployment addresses
        logDeploymentAddresses();
    }
    
    function deployImplementations() internal {
        console.log("\n=== Deploying Implementations ===");
        
        // Deploy AccountToken implementation
        accountTokenImpl = address(new AccountToken());
        console.log("AccountToken implementation:", accountTokenImpl);
        
        // Deploy FeeController implementation
        feeControllerImpl = address(new FeeController());
        console.log("FeeController implementation:", feeControllerImpl);
        
        // Deploy Vault implementation
        vaultImpl = address(new Vault());
        console.log("Vault implementation:", vaultImpl);
        
        // Deploy StakingRewards implementation
        stakingRewardsImpl = address(new StakingRewards());
        console.log("StakingRewards implementation:", stakingRewardsImpl);
    }
    
    function deployProxies(address deployer) internal {
        console.log("\n=== Deploying Proxies ===");
        
        // Deploy FeeController proxy first (needed by others)
        bytes memory feeControllerInitData = abi.encodeWithSelector(
            FeeController.initialize.selector,
            deployer, // admin
            deployer, // feeRecipient
            100, // depositFeeRate (1%)
            100, // redemptionFeeRate (1%)
            50   // stakingFeeRate (0.5%)
        );
        feeControllerProxy = address(new ERC1967Proxy(feeControllerImpl, feeControllerInitData));
        console.log("FeeController proxy:", feeControllerProxy);
        
        // Deploy AccountToken proxy
        bytes memory accountTokenInitData = abi.encodeWithSelector(
            AccountToken.initialize.selector,
            "Tokenized Trading Account", // name
            "TTA", // symbol
            deployer, // owner
            feeControllerProxy // feeController
        );
        accountTokenProxy = address(new ERC1967Proxy(accountTokenImpl, accountTokenInitData));
        console.log("AccountToken proxy:", accountTokenProxy);
        
        // Deploy Vault proxy
        // We'll use a mock USDC address for testing (deployer address)
        bytes memory vaultInitData = abi.encodeWithSelector(
            Vault.initialize.selector,
            accountTokenProxy, // _accountToken
            deployer, // _underlyingAsset (mock USDC)
            feeControllerProxy, // _feeController
            deployer, // _admin
            1000000, // _minimumDeposit (1 USDC with 6 decimals)
            1000000  // _minimumRedemption (1 USDC with 6 decimals)
        );
        vaultProxy = address(new ERC1967Proxy(vaultImpl, vaultInitData));
        console.log("Vault proxy:", vaultProxy);
        
        // Deploy StakingRewards proxy
        bytes memory stakingInitData = abi.encodeWithSelector(
            StakingRewards.initialize.selector,
            deployer, // _admin
            accountTokenProxy, // _stakingToken
            accountTokenProxy, // _rewardToken (same as staking token)
            feeControllerProxy, // _feeController
            30 days // _rewardsDuration (30 days)
        );
        stakingRewardsProxy = address(new ERC1967Proxy(stakingRewardsImpl, stakingInitData));
        console.log("StakingRewards proxy:", stakingRewardsProxy);
    }
    
    function configureContracts(address deployer) internal {
        console.log("\n=== Configuring Contracts ===");
        
        // Set vault as minter for AccountToken
        AccountToken(accountTokenProxy).grantRole(
            AccountToken(accountTokenProxy).MINTER_ROLE(),
            vaultProxy
        );
        console.log("Granted MINTER_ROLE to Vault");
        
        // Set staking contract as minter for rewards
        AccountToken(accountTokenProxy).grantRole(
            AccountToken(accountTokenProxy).MINTER_ROLE(),
            stakingRewardsProxy
        );
        console.log("Granted MINTER_ROLE to StakingRewards");
        
        // Fees are already configured during initialization
        console.log("Initial fees configured: 1% deposit, 1% redemption, 0.5% staking");
    }
    
    function logDeploymentAddresses() internal view {
        console.log("\n=== Deployment Summary ===");
        console.log("AccountToken Proxy:", accountTokenProxy);
        console.log("FeeController Proxy:", feeControllerProxy);
        console.log("Vault Proxy:", vaultProxy);
        console.log("StakingRewards Proxy:", stakingRewardsProxy);
        console.log("\nImplementations:");
        console.log("AccountToken Impl:", accountTokenImpl);
        console.log("FeeController Impl:", feeControllerImpl);
        console.log("Vault Impl:", vaultImpl);
        console.log("StakingRewards Impl:", stakingRewardsImpl);
    }
}