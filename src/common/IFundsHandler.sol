// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault FundsHandler. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Arbitrum only, the accounting chain).
interface IFundsHandler {
  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error CannotGetAssetDecimals(address asset);
  error ChainIdAlreadyPresent();
  error ChainIdNotPresent();
  error InvalidDestinationChainId();
  error InvalidInitialization();
  error NativeTransferFailed();
  error NotInitializing();
  error OnlyGateway();
  error OnlyStableVault();
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error TransferHelperBalanceNotConsumed(address asset);
  error ZeroAddress();
  error ZeroAmount();

  event AuthorityUpdated(address authority);
  event EarningChainAdded(uint256 chainId);
  event EarningChainRemoved(uint256 chainId);
  event Initialized(uint64 version);
  event NativeRescued(address indexed to, uint256 amount);
  event TokensRescued(address indexed token, address indexed to, uint256 amount);

  function addEarningChain(uint256 chainId) external;
  function authority() external view returns (address);
  function fundsArrivedFromChainCallback(address asset, uint256 amount) external;
  function getAggregatedBalance() external view returns (uint256);
  function getEarningChainIds() external view returns (uint256[] memory);
  function initialize(address accessManager) external;
  function isConsumingScheduledOp() external view returns (bytes4);
  function processDeposit(address asset, uint256 amount) external;
  function processWithdrawal(address asset, uint256 amount) external;
  function pushFundsToChain(
    address asset,
    uint256 amount,
    uint256 chainId,
    address bridgeAdapter,
    uint256 receiverExecutionGasLimit,
    bytes memory bridgeAdapterData,
    bytes memory policyData
  ) external payable;
  function removeEarningChain(uint256 chainId) external;
  function rescueNative(uint256 amount) external;
  function rescueTokens(address token, uint256 amount) external;
  function setAuthority(address newAuthority) external;
}
