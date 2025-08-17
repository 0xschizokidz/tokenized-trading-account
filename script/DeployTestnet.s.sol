// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import {Script, console} from "forge-std/Script.sol";
import {AccountToken} from "../src/AccountToken.sol";
import {FeeController} from "../src/FeeController.sol";
import {Vault} from "../src/Vault.sol";
import {StakingRewards} from "../src/StakingRewards.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract DeployTestnetScript is Script {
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
    
    // Testnet USDC address (Sepolia)
    address constant SEPOLIA_USDC = 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238;
    
    function run() external {
        // Get private key from environment variable
        string memory privateKeyStr = vm.envString("PRIVATE_KEY");
        uint256 deployerPrivateKey;
        
        // Handle private key with or without 0x prefix
        if (bytes(privateKeyStr).length > 2 && 
            bytes(privateKeyStr)[0] == '0' && 
            bytes(privateKeyStr)[1] == 'x') {
            deployerPrivateKey = vm.parseUint(privateKeyStr);
        } else {
            deployerPrivateKey = vm.parseUint(string(abi.encodePacked("0x", privateKeyStr)));
        }
        
        address deployer = vm.addr(deployerPrivateKey);
        
        require(deployer != address(0), "Invalid deployer address");
        require(deployer.balance > 0.1 ether, "Insufficient ETH balance for deployment");
        
        vm.startBroadcast(deployerPrivateKey);
        
        console.log("Deploying to testnet with account:", deployer);
        console.log("Account balance:", deployer.balance);
        console.log("Using USDC address:", SEPOLIA_USDC);
        
        // Deploy implementations
        deployImplementations();
        
        // Deploy proxies with initialization
        deployProxies(deployer);
        
        // Configure contracts
        configureContracts(deployer);
        
        vm.stopBroadcast();
        
        // Log deployment addresses
        logDeploymentAddresses();
        
        // Save deployment addresses to file
        saveDeploymentAddresses();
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
            50, // depositFeeRate (0.5% for testnet)
            50, // redemptionFeeRate (0.5% for testnet)
            25  // stakingFeeRate (0.25% for testnet)
        );
        feeControllerProxy = address(new ERC1967Proxy(feeControllerImpl, feeControllerInitData));
        console.log("FeeController proxy:", feeControllerProxy);
        
        // Deploy AccountToken proxy
        bytes memory accountTokenInitData = abi.encodeWithSelector(
            AccountToken.initialize.selector,
            "Tokenized Trading Account Testnet", // name
            "TTA-TEST", // symbol
            deployer, // owner
            feeControllerProxy // feeController
        );
        accountTokenProxy = address(new ERC1967Proxy(accountTokenImpl, accountTokenInitData));
        console.log("AccountToken proxy:", accountTokenProxy);
        
        // Deploy Vault proxy with testnet USDC
        bytes memory vaultInitData = abi.encodeWithSelector(
            Vault.initialize.selector,
            accountTokenProxy, // _accountToken
            SEPOLIA_USDC, // _underlyingAsset (Sepolia USDC)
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
            7 days // _rewardsDuration (7 days for testnet)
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
        
        console.log("Testnet fees configured: 0.5% deposit, 0.5% redemption, 0.25% staking");
    }
    
    function logDeploymentAddresses() internal view {
        console.log("\n=== Testnet Deployment Summary ===");
        console.log("Network: Sepolia Testnet");
        console.log("USDC Address:", SEPOLIA_USDC);
        console.log("\nProxy Contracts:");
        console.log("AccountToken Proxy:", accountTokenProxy);
        console.log("FeeController Proxy:", feeControllerProxy);
        console.log("Vault Proxy:", vaultProxy);
        console.log("StakingRewards Proxy:", stakingRewardsProxy);
        console.log("\nImplementation Contracts:");
        console.log("AccountToken Impl:", accountTokenImpl);
        console.log("FeeController Impl:", feeControllerImpl);
        console.log("Vault Impl:", vaultImpl);
        console.log("StakingRewards Impl:", stakingRewardsImpl);
    }
    
    function saveDeploymentAddresses() internal {
        string memory json = string.concat(
            '{',
            '"network": "sepolia",',
            '"chainId": 11155111,',
            '"usdc": "', vm.toString(SEPOLIA_USDC), '",',
            '"contracts": {',
            '"AccountToken": "', vm.toString(accountTokenProxy), '",',
            '"FeeController": "', vm.toString(feeControllerProxy), '",',
            '"Vault": "', vm.toString(vaultProxy), '",',
            '"StakingRewards": "', vm.toString(stakingRewardsProxy), '"',
            '},',
            '"implementations": {',
            '"AccountToken": "', vm.toString(accountTokenImpl), '",',
            '"FeeController": "', vm.toString(feeControllerImpl), '",',
            '"Vault": "', vm.toString(vaultImpl), '",',
            '"StakingRewards": "', vm.toString(stakingRewardsImpl), '"',
            '}',
            '}'
        );
        
        vm.writeFile("deployments/sepolia.json", json);
        console.log("\nDeployment addresses saved to deployments/sepolia.json");
    }
}