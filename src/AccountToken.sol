// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC20/extensions/ERC20PausableUpgradeable.sol";

import "@openzeppelin/contracts-upgradeable/token/ERC20/extensions/ERC20PermitUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

/**
 * @title AccountToken
 * @dev ERC20 token representing tokenized trading account deposits
 * Features:
 * - Upgradeable via UUPS proxy pattern
 * - Role-based access control
 * - Pausable transfers
 * - Snapshot functionality for historical balances
 * - EIP-2612 permit functionality for gasless approvals
 */
contract AccountToken is
    Initializable,
    ERC20Upgradeable,
    ERC20PausableUpgradeable,

    ERC20PermitUpgradeable,
    AccessControlUpgradeable,
    UUPSUpgradeable
{
    // Role definitions
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");

    // Events
    event TokensMinted(address indexed to, uint256 amount, address indexed minter);
    event TokensBurned(address indexed from, uint256 amount, address indexed burner);


    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract
     * @param name Token name
     * @param symbol Token symbol
     * @param admin Address to receive admin role
     */
    function initialize(
        string memory name,
        string memory symbol,
        address admin
    ) public initializer {
        require(admin != address(0), "AccountToken: admin cannot be zero address");

        __ERC20_init(name, symbol);
        __ERC20Pausable_init();

        __ERC20Permit_init(name);
        __AccessControl_init();
        __UUPSUpgradeable_init();

        // Grant roles to admin
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
        _grantRole(UPGRADER_ROLE, admin);
        
        // Mint initial supply to admin
        uint256 initialSupply = 1000000 * 10**18; // 1M tokens with 18 decimals
        _mint(admin, initialSupply);
    }

    /**
     * @dev Mint tokens to specified address
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        require(to != address(0), "AccountToken: cannot mint to zero address");
        require(amount > 0, "AccountToken: amount must be greater than zero");
        
        _mint(to, amount);
        emit TokensMinted(to, amount, msg.sender);
    }

    /**
     * @dev Burn tokens from specified address
     * @param from Address to burn tokens from
     * @param amount Amount of tokens to burn
     */
    function burn(address from, uint256 amount) public onlyRole(MINTER_ROLE) {
        require(from != address(0), "AccountToken: cannot burn from zero address");
        require(amount > 0, "AccountToken: amount must be greater than zero");
        require(balanceOf(from) >= amount, "AccountToken: insufficient balance to burn");
        
        _burn(from, amount);
        emit TokensBurned(from, amount, msg.sender);
    }

    /**
     * @dev Pause all token transfers
     */
    function pause() public onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause all token transfers
     */
    function unpause() public onlyRole(PAUSER_ROLE) {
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
     * @dev Override required by multiple inheritance
     */
    function _update(address from, address to, uint256 value)
        internal
        override(ERC20Upgradeable, ERC20PausableUpgradeable)
    {
        super._update(from, to, value);
    }

    /**
     * @dev Get version of the contract
     * @return Version string
     */
    function version() public pure returns (string memory) {
        return "1.0.0";
    }
}