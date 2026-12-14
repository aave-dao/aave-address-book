// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault Allocator. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod, Ethereum and Arbitrum).
interface IAllocator {
  struct AllocationParams {
    address asset;
    address strategy;
    uint256 amount;
  }

  struct AllocatorBalance {
    address asset;
    uint256 amount;
  }

  struct DeallocationParams {
    address asset;
    address strategy;
    uint256 amount;
  }

  struct RebalanceParams {
    DeallocationParams[] deallocations;
    SwapParams[] swaps;
    AllocationParams[] allocations;
  }

  struct StrategyConfig {
    address asset;
    bool isRegistered;
    bool depositAllowed;
    bool isTrusted;
  }

  struct SwapParams {
    address assetIn;
    uint256 amountIn;
    address assetOut;
    address swapper;
    bytes data;
  }

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error AddressAlreadyWhitelisted();
  error AddressNotWhitelisted();
  error AlreadyDistrusted();
  error AlreadyTrusted();
  error CannotGetAssetDecimals(address asset);
  error DepositIntoStrategyFailed(address strategy);
  error DepositsToStrategyDisabled(address strategy);
  error InsufficientAmountOut();
  error InsufficientFunds();
  error InvalidAmount();
  error InvalidAsset(address asset);
  error InvalidInitialization();
  error InvalidParameter();
  error InvalidWithdrawalQueue();
  error NativeTransferFailed();
  error NotInitializing();
  error OnlySelf();
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error StrategyNotTrusted(address strategy);
  error StrategyStillHasFunds(address strategy);
  error TooManyStrategies(address asset);
  error TransferHelperBalanceNotConsumed(address asset);
  error UnsupportedAsset(address asset);
  error ZeroAddress();
  error ZeroAmount();
  error ZeroShareBalance(address strategy);

  event AssetAllocated(
    address indexed asset,
    address indexed strategy,
    uint256 amount,
    uint256 actualDepositedAmount
  );
  event AssetDeallocated(address indexed asset, address indexed strategy, uint256 amount);
  event AssetLeftIdle(address indexed asset, uint256 amount);
  event AssetToppedUp(address indexed asset, uint256 amount);
  event AssetsSwapped(
    address indexed assetIn,
    address indexed assetOut,
    uint256 amountIn,
    uint256 amountOut
  );
  event AuthorityUpdated(address authority);
  event Initialized(uint64 version);
  event StrategyAdded(address indexed asset, address indexed strategy);
  event StrategyDepositsToggled(address indexed strategy, bool depositsEnabled);
  event StrategyDistrusted(address indexed strategy);
  event StrategyRemoved(address indexed asset, address indexed strategy);
  event StrategyTrusted(address indexed strategy);
  event StrategyWithdrawalFailed(address indexed strategy, address indexed asset, uint256 amount);
  event TokensRescued(address indexed token, address indexed to, uint256 amount);
  event WithdrawalQueueSet(address indexed asset, address[] queue);

  function addStrategy(address asset, address strategy) external;
  function authority() external view returns (address);
  function deposit(address asset, uint256 amount) external;
  function disableDepositsToStrategy(address strategy) external;
  function distrustStrategy(address strategy) external;
  function enableDepositsToStrategy(address strategy) external;
  function getAssetBalance(address asset) external view returns (uint256);
  function getAssetBalanceInStrategy(address strategy) external view returns (uint256);
  function getStrategiesForAsset(address asset) external view returns (address[] memory);
  function getStrategyConfig(
    address strategy
  ) external view returns (IAllocator.StrategyConfig memory);
  function getTrustedAssetBalance(address asset) external view returns (uint256);
  function getTrustedAssetBalances() external view returns (IAllocator.AllocatorBalance[] memory);
  function getWithdrawalQueue(address asset) external view returns (address[] memory);
  function initialize(address accessManager) external;
  function isConsumingScheduledOp() external view returns (bytes4);
  function isStrategySupported(address strategy) external view returns (bool);
  function isStrategySupportedForAsset(
    address asset,
    address strategy
  ) external view returns (bool);
  function isStrategyTrusted(address strategy) external view returns (bool);
  function multicall(bytes[] memory data) external returns (bytes[] memory);
  function rebalance(IAllocator.RebalanceParams[] memory params, bytes memory policyData) external;
  function removeStrategy(address strategy) external;
  function rescueTokens(address token, uint256 amount) external;
  function setAuthority(address newAuthority) external;
  function setWithdrawalQueue(address asset, address[] memory newWithdrawalQueue) external;
  function topUp(address asset, uint256 amount) external;
  function trustStrategy(address strategy) external;
  function tryWithdrawFromStrategy(
    address asset,
    uint256 amount,
    address strategy
  ) external returns (uint256);
  function withdraw(address asset, uint256 amount) external;
}
