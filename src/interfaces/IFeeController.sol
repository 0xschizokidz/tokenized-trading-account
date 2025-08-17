// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

/**
 * @title IFeeController
 * @dev Interface for the fee controller contract
 */
interface IFeeController {
    /**
     * @dev Calculate deposit fee
     * @param amount Deposit amount
     * @return fee Fee amount
     */
    function calculateDepositFee(uint256 amount) external view returns (uint256 fee);

    /**
     * @dev Calculate redemption fee
     * @param amount Redemption amount
     * @return fee Fee amount
     */
    function calculateRedemptionFee(uint256 amount) external view returns (uint256 fee);

    /**
     * @dev Calculate staking fee
     * @param amount Staking amount
     * @return fee Fee amount
     */
    function calculateStakingFee(uint256 amount) external view returns (uint256 fee);

    /**
     * @dev Get deposit fee rate
     * @return rate Fee rate in basis points (e.g., 100 = 1%)
     */
    function getDepositFeeRate() external view returns (uint256 rate);

    /**
     * @dev Get redemption fee rate
     * @return rate Fee rate in basis points (e.g., 100 = 1%)
     */
    function getRedemptionFeeRate() external view returns (uint256 rate);

    /**
     * @dev Get staking fee rate
     * @return rate Fee rate in basis points (e.g., 100 = 1%)
     */
    function getStakingFeeRate() external view returns (uint256 rate);

    /**
     * @dev Check if fees are enabled
     * @return enabled True if fees are enabled
     */
    function areFeesEnabled() external view returns (bool enabled);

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
    ) external;
}