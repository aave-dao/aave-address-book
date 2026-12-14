// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault ChainBalanceOracle. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Arbitrum only, the accounting chain).
interface IChainBalanceOracle {
  struct ChainBalance {
    uint256 balanceRay;
    uint256 lastUpdateTimestamp;
    uint256 sourceChainTimestamp;
    uint256 sourceChainBlockNumber;
    bool isStale;
  }

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error ChainBalanceOracleAdapterNotFound(uint256 chainId);
  error InvalidInitialization();
  error NotInitializing();

  event AuthorityUpdated(address authority);
  event ChainBalanceAdapterSet(
    uint256 indexed chainId,
    address indexed previousAdapter,
    address indexed newAdapter
  );
  event Initialized(uint64 version);

  function authority() external view returns (address);
  function getChainBalance(
    uint256 chainId
  ) external view returns (IChainBalanceOracle.ChainBalance memory);
  function getChainBalanceOracleAdapter(uint256 chainId) external view returns (address);
  function initialize(address accessManager) external;
  function isConsumingScheduledOp() external view returns (bytes4);
  function setAuthority(address newAuthority) external;
  function setChainBalanceOracleAdapter(uint256 chainId, address adapter) external;
}
