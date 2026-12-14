// SPDX-License-Identifier: MIT
pragma solidity ^0.8.8;

// Stable Vault AccountingChainGateway. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Arbitrum only, the accounting chain).
interface IAccountingChainGateway {
  type DataOnlyBridgeAdapterMode is uint8;

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error AdapterNotFound();
  error AddressAlreadyWhitelisted();
  error AddressNotWhitelisted();
  error CannotRemoveLastDataOnlyBridgeAdapter();
  error DataNotAllowedWithFunds();
  error InvalidDataOnlyBridgeAdapterRemovalId(bytes32 actual, bytes32 expected);
  error InvalidDataOnlyMessage();
  error InvalidInitialization();
  error InvalidMessageType();
  error InvalidParameter();
  error NativeTransferFailed();
  error NotInitializing();
  error OnlyFundsHandler();
  error OnlyIouTokenManager();
  error SafeERC20FailedOperation(address token);
  error StaleChainBalance();
  error UnexpectedDataOnlyBridgeAdapterMode(uint8 actual, uint8 expected);
  error ZeroAddress();
  error ZeroAmount();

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

  function addDataOnlyBridgeAdapter(uint256 chainId, address bridgeAdapter) external;
  function addFundsBridgeAdapter(address asset, uint256 chainId, address bridgeAdapter) external;
  function authority() external view returns (address);
  function finalizeDataOnlyBridgeAdapterRemoval(
    uint256 chainId,
    address bridgeAdapter,
    bytes32 removalId
  ) external;
  function getDataOnlyBridgeAdapterMode(
    uint256 chainId,
    address bridgeAdapter
  ) external view returns (IAccountingChainGateway.DataOnlyBridgeAdapterMode);
  function getDataOnlyBridgeAdapterRemovalId(
    uint256 chainId,
    address bridgeAdapter
  ) external view returns (bytes32);
  function getFundsHandler() external view returns (address);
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
  function sendPushFundsToChainMessage(
    address asset,
    uint256 amount,
    uint256 targetChainId,
    address bridgeAdapter,
    address feePayer,
    uint256 receiverExecutionGasLimit,
    bytes memory bridgeAdapterData
  ) external payable;
  function setAuthority(address newAuthority) external;
}
