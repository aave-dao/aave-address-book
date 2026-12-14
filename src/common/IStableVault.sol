// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault StableVault. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Arbitrum only, the accounting chain).
interface IStableVault {
  struct SubVaultData {
    uint256 perSecondRate;
    uint256 id;
  }

  struct UserRateData {
    address user;
    uint256 newPerSecondRate;
  }

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error CannotGetAssetDecimals(address asset);
  error InsufficientAmountOut();
  error InsufficientAssets(address user, uint256 amountRequestedRay, uint256 amountAvailableRay);
  error InsufficientFunds();
  error InvalidAmount();
  error InvalidInitialization();
  error InvalidParameter();
  error InvalidRate();
  error NativeTransferFailed();
  error NonExistentPosition();
  error NotInitializing();
  error OnlyUser();
  error RedundantRate(address user, uint256 newPerSecondRate);
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error SubVaultAlreadyExists();
  error SubVaultDoesNotExist();
  error SurplusInterestClaimLeadsToInsolvency();
  error TooManyActiveSubVaults();
  error TransferHelperBalanceNotConsumed(address asset);
  error TreasuryNotSet();
  error UnsupportedAsset(address asset);
  error ZeroAddress();
  error ZeroAmount();

  event AuthorityUpdated(address authority);
  event DefaultSubVaultSet(uint256 indexed subVaultId, uint256 perSecondRate);
  event Deposit(address indexed user, address indexed asset, uint256 amount);
  event Initialized(uint64 version);
  event NativeRescued(address indexed to, uint256 amount);
  event SetUserRateSkipped(
    address indexed user,
    uint256 indexed attemptedSubVaultId,
    uint256 attemptedNewPerSecondRate
  );
  event SubVaultActivated(uint256 indexed subVaultId);
  event SubVaultCreated(uint256 indexed subVaultId, uint256 perSecondRate);
  event SubVaultDeactivated(uint256 indexed subVaultId);
  event SubVaultRateSet(uint256 indexed subVaultId, uint256 newPerSecondRate);
  event SurplusInterestClaimed(address[] assets, uint256[] amounts);
  event TokensRescued(address indexed token, address indexed to, uint256 amount);
  event Transfer(address indexed from, address indexed to, uint256 amountRay);
  event TreasurySet(address indexed treasury);
  event UserRateSet(address indexed user, uint256 indexed subVaultId, uint256 newPerSecondRate);
  event WithdrawalExecuted(address indexed user, address asset, uint256 amount);
  event WithdrawalRequested(
    address indexed user,
    uint256 subVaultId,
    uint256 redeemedIouTokenAmountRay,
    uint256 guaranteedWithdrawableAmountRay
  );

  function authority() external view returns (address);
  function balanceOf(address account) external view returns (uint256);
  function claimSurplusInterest(address[] memory assets, uint256[] memory amounts) external;
  function decimals() external pure returns (uint8);
  function deposit(address user, address asset, uint256 amount, bytes memory policyData) external;
  function executeWithdrawal(
    address user,
    address assetOut,
    uint256 minAmountOut,
    uint256 iouAmountRay,
    bytes memory policyData
  ) external;
  function getActiveSubVaults() external view returns (IStableVault.SubVaultData[] memory);
  function getAggregatedBalance() external view returns (uint256);
  function getClaimableSurplusInterest() external view returns (uint256);
  function getDefaultSubVault() external view returns (IStableVault.SubVaultData memory);
  function getGlobalOriginalDepositAmount() external view returns (uint256);
  function getMaxValidPerSecondRate() external view returns (uint256);
  function getSubVaultConversionRate(uint256 subVaultId) external view returns (uint256);
  function getSubVaultIdByRate(uint256 perSecondRate) external view returns (uint256);
  function getSubVaultRateById(uint256 subVaultId) external view returns (uint256);
  function getTreasury() external view returns (address);
  function getUserBalance(address user) external view returns (uint256);
  function getUserSubVault(address user) external view returns (IStableVault.SubVaultData memory);
  function getVaultObligations() external view returns (uint256);
  function initialize(
    address accessManager,
    address treasury,
    uint256 defaultSubVaultPerSecondRate,
    string memory name_,
    string memory symbol_
  ) external;
  function isConsumingScheduledOp() external view returns (bytes4);
  function multicall(bytes[] memory data) external returns (bytes[] memory);
  function name() external view returns (string memory);
  function requestWithdrawal(
    address user,
    uint256 requestedAmountInRay,
    bytes memory policyData
  ) external returns (uint256);
  function rescueNative(uint256 amount) external;
  function rescueTokens(address token, uint256 amount) external;
  function setAuthority(address newAuthority) external;
  function setDefaultSubVault(uint256 perSecondRate) external;
  function setSubVaultRate(uint256 subVaultId, uint256 newPerSecondRate) external;
  function setTreasury(address treasury) external;
  function setUserRate(IStableVault.UserRateData[] memory userRateData) external;
  function symbol() external view returns (string memory);
  function totalSupply() external view returns (uint256);
  function transfer(address to, uint256 amountRay) external returns (bool);
  function transferAll(address to) external returns (bool);
}
