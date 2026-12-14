// SPDX-License-Identifier: MIT
pragma solidity ^0.8.8;

// Stable Vault EarningChainGateway. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Ethereum only, the earning chain).
interface IEarningChainGateway {
  type DataOnlyBridgeAdapterMode is uint8;

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error AdapterNotFound();
  error AddressAlreadyWhitelisted();
  error AddressNotWhitelisted();
  error CannotGetAssetDecimals(address asset);
  error CannotRemoveLastDataOnlyBridgeAdapter();
  error DataNotAllowedWithFunds();
  error InsufficientAmountOut();
  error InvalidAmount();
  error InvalidDataOnlyBridgeAdapterRemovalId(bytes32 actual, bytes32 expected);
  error InvalidDataOnlyMessage();
  error InvalidGasLimit();
  error InvalidInitialization();
  error InvalidMessageType();
  error InvalidParameter();
  error NativeTransferFailed();
  error NotInitializing();
  error OnlyIouTokenManager();
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error TransferHelperBalanceNotConsumed(address asset);
  error UnexpectedDataOnlyBridgeAdapterMode(uint8 actual, uint8 expected);
  error ZeroAddress();
  error ZeroAmount();

  event AssetOutflow(address indexed asset, uint256 amount);
  event AuthorityUpdated(address authority);
  event DataOnlyBridgeAdapterAdded(uint256 chainId, address bridgeAdapter);
  event DataOnlyBridgeAdapterRemovalFinalized(uint256 chainId, address bridgeAdapter);
  event DataOnlyBridgeAdapterRemovalInitiated(
    uint256 chainId,
    address bridgeAdapter,
    bytes32 removalId
  );
  event FundsBridgeAdapterAdded(address asset, uint256 chainId, address bridgeAdapter);
  event FundsBridgeAdapterRemoved(address asset, uint256 chainId, address bridgeAdapter);
  event FundsReceived(address asset, uint256 amount, uint256 sourceChainId);
  event FundsSent(address asset, uint256 amount, uint256 destinationChainId);
  event Initialized(uint64 version);
  event NativeRescued(address indexed to, uint256 amount);
  event TokensRescued(address indexed token, address indexed to, uint256 amount);

  function MIN_BURN_IOU_TOKEN_PAYLOAD_EXECUTION_GAS_LIMIT() external view returns (uint256);
  function addDataOnlyBridgeAdapter(uint256 chainId, address bridgeAdapter) external;
  function addFundsBridgeAdapter(address asset, uint256 chainId, address bridgeAdapter) external;
  function authority() external view returns (address);
  function exchangeIouTokens(
    uint256 iouTokenAmountRay,
    address assetOut,
    uint256 minAmountOut,
    address receiver,
    address bridgeAdapter,
    uint256 payloadExecutionGasLimit,
    bytes memory bridgeAdapterData,
    bytes memory policyData
  ) external payable returns (uint256);
  function finalizeDataOnlyBridgeAdapterRemoval(
    uint256 chainId,
    address bridgeAdapter,
    bytes32 removalId
  ) external;
  function getAccountingChainId() external view returns (uint256);
  function getAggregatedBalance() external view returns (uint256);
  function getDataOnlyBridgeAdapterMode(
    uint256 chainId,
    address bridgeAdapter
  ) external view returns (IEarningChainGateway.DataOnlyBridgeAdapterMode);
  function getDataOnlyBridgeAdapterRemovalId(
    uint256 chainId,
    address bridgeAdapter
  ) external view returns (bytes32);
  function getIouTokenManager() external view returns (address);
  function initialize(address accessManager) external;
  function initiateDataOnlyBridgeAdapterRemoval(
    uint256 chainId,
    address bridgeAdapter
  ) external returns (bytes32 removalId);
  function isConsumingScheduledOp() external view returns (bytes4);
  function isFundsBridgeAdapterSupported(
    address asset,
    uint256 chainId,
    address bridgeAdapter
  ) external view returns (bool);
  function pushFundsToAccountingChain(
    address asset,
    uint256 amount,
    address bridgeAdapter,
    uint256 receiverExecutionGasLimit,
    bytes memory bridgeAdapterData,
    bytes memory policyData
  ) external payable;
  function receiveMessage(
    uint256 sourceChainId,
    address asset,
    uint256 amount,
    bytes memory data
  ) external;
  function removeFundsBridgeAdapter(address asset, uint256 chainId, address bridgeAdapter) external;
  function rescueNative(uint256 amount) external;
  function rescueTokens(address token, uint256 amount) external;
  function sendBridgeIouTokenMessageWithFeePayer(
    uint256 destinationChainId,
    address iouTokenRecipient,
    uint256 iouTokenAmountRay,
    address bridgeAdapter,
    address feePayer,
    uint256 payloadExecutionGasLimit,
    bytes memory bridgeAdapterData
  ) external payable;
  function setAuthority(address newAuthority) external;
}
