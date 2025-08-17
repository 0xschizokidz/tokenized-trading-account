// Contract ABIs for frontend interaction
export const AccountTokenABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function totalSupply() view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function mint(address to, uint256 amount)',
  'function burn(uint256 amount)',
  'function decimals() view returns (uint8)',
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Approval(address indexed owner, address indexed spender, uint256 value)',
];

export const VaultABI = [
  'function deposit(uint256 amount) returns (uint256)',
  'function redeem(uint256 shares) returns (uint256)',
  'function totalAssets() view returns (uint256)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function convertToShares(uint256 assets) view returns (uint256)',
  'function convertToAssets(uint256 shares) view returns (uint256)',
  'function previewDeposit(uint256 assets) view returns (uint256)',
  'function previewRedeem(uint256 shares) view returns (uint256)',
  'function asset() view returns (address)',
  'function getDepositFee() view returns (uint256)',
  'function getRedemptionFee() view returns (uint256)',
  'event Deposit(address indexed caller, address indexed owner, uint256 assets, uint256 shares)',
  'event Withdraw(address indexed caller, address indexed receiver, address indexed owner, uint256 assets, uint256 shares)',
];

export const FeeControllerABI = [
  'function getDepositFee() view returns (uint256)',
  'function getRedemptionFee() view returns (uint256)',
  'function setDepositFee(uint256 _fee)',
  'function setRedemptionFee(uint256 _fee)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
  'function ADMIN_ROLE() view returns (bytes32)',
  'event DepositFeeUpdated(uint256 oldFee, uint256 newFee)',
  'event RedemptionFeeUpdated(uint256 oldFee, uint256 newFee)',
];

export const StakingRewardsABI = [
  'function stake(uint256 amount)',
  'function withdraw(uint256 amount)',
  'function getReward()',
  'function exit()',
  'function balanceOf(address account) view returns (uint256)',
  'function earned(address account) view returns (uint256)',
  'function totalSupply() view returns (uint256)',
  'function rewardRate() view returns (uint256)',
  'function rewardsDuration() view returns (uint256)',
  'function periodFinish() view returns (uint256)',
  'function lastUpdateTime() view returns (uint256)',
  'function rewardPerTokenStored() view returns (uint256)',
  'function stakingToken() view returns (address)',
  'function rewardToken() view returns (address)',
  'event Staked(address indexed user, uint256 amount)',
  'event Withdrawn(address indexed user, uint256 amount)',
  'event RewardPaid(address indexed user, uint256 reward)',
];