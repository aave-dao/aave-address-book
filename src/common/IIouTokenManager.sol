// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault IouTokenManager. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod, Ethereum and Arbitrum).
interface IIouTokenManager {
  error InsufficientLockedBalance();
  error InvalidDestinationChainId();
  error InvalidInitialization();
  error InvalidParameter();
  error NotAuthorized();
  error NotInitializing();
  error OnlyAccountingChain();
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error ZeroAddress();
  error ZeroAmount();

  event Initialized(uint64 version);
  event LockedTokensBurned(address indexed from, uint256 amountRay);
  event LockedTokensReleased(address indexed to, uint256 amountRay);
  event TokensBridged(
    uint256 indexed destinationChainId,
    address indexed iouTokenRecipient,
    uint256 iouTokenAmountRay
  );
  event TokensLocked(address indexed from, uint256 amountRay);

  function bridgeTokens(
    uint256 destinationChainId,
    address iouTokenRecipient,
    uint256 iouTokenAmountRay,
    address bridgeAdapter,
    uint256 payloadExecutionGasLimit,
    bytes memory bridgeAdapterData
  ) external payable;
  function burnLockedTokens(uint256 amount) external;
  function burnTokens(address from, uint256 amount) external;
  function getAsset() external view returns (address);
  function getLockedBalance() external view returns (uint256);
  function mintTokens(address to, uint256 amount) external;
  function releaseTokens(address to, uint256 amount) external;
}
