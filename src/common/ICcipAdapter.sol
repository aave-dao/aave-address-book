// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault CcipAdapter. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod, Ethereum and Arbitrum).
interface ICcipAdapter {
  struct Any2EVMMessage {
    bytes32 messageId;
    uint64 sourceChainSelector;
    bytes sender;
    bytes data;
    EVMTokenAmount[] destTokenAmounts;
  }

  struct EVMTokenAmount {
    address token;
    uint256 amount;
  }

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error AlreadyConfigured();
  error InsufficientFunds();
  error InvalidParameter();
  error InvalidTokenCount();
  error NativeTransferFailed();
  error OnlyBridgeRouter();
  error OnlyDestinationChainAdapter();
  error OnlyGateway();
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error TransferHelperBalanceNotConsumed(address asset);
  error UnexpectedCcipRouterAllowance(address token, uint256 remainingAllowance);
  error UnexpectedDataLength();
  error ZeroAddress();

  event AuthorityUpdated(address authority);
  event ChainSelectorSet(uint256 indexed chainId, uint64 indexed ccipChainSelector);
  event DestinationChainAdapterSet(
    uint256 indexed chainId,
    address indexed destinationChainAdapter
  );
  event FeeRefunded(address indexed feePayer, address indexed feeToken, uint256 amount);
  event MessagePublished(bytes32 indexed messageId);
  event MessageReceived(bytes32 indexed messageId);
  event MessageRetried(bytes32 indexed originalMessageId, bytes32 indexed retryMessageId);
  event NativeRescued(address indexed to, uint256 amount);
  event TokensRescued(address indexed token, address indexed to, uint256 amount);

  function authority() external view returns (address);
  function ccipReceive(ICcipAdapter.Any2EVMMessage memory message) external;
  function getChainId(uint64 ccipChainSelector) external view returns (uint256);
  function getChainSelector(uint256 chainId) external view returns (uint64);
  function getDataOnlyReceiveGasOverhead()
    external
    pure
    returns (uint256 dataOnlyReceiveGasOverhead);
  function getDestinationChainAdapter(uint256 chainId) external view returns (address);
  function getGateway() external view returns (address);
  function getRouter() external view returns (address);
  function isConsumingScheduledOp() external view returns (bytes4);
  function publishDataOnlyMessage(
    uint256 destinationChainId,
    bytes memory messageData,
    address feePayer,
    uint256 payloadExecutionGasLimit,
    bytes memory bridgeAdapterData
  ) external payable;
  function publishMessageWithFunds(
    uint256 destinationChainId,
    address asset,
    uint256 amount,
    bytes memory messageData,
    address feePayer,
    uint256 receiverExecutionGasLimit,
    bytes memory bridgeAdapterData
  ) external payable;
  function replayFundsReceiving(address asset, uint256 amount) external;
  function rescueNative(uint256 amount) external;
  function rescueTokens(address token, uint256 amount) external;
  function setAuthority(address newAuthority) external;
  function setChainSelector(uint256 chainId, uint64 ccipChainSelector) external;
  function setDestinationChainAdapter(uint256 chainId, address destinationChainAdapter) external;
  function supportsInterface(bytes4 interfaceId) external pure returns (bool);
}
