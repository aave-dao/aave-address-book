// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault ChainlinkL2ChainBalanceOracleAdapter. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Arbitrum only, one per earning chain).
interface IChainBalanceOracleAdapter {
  struct ChainBalance {
    uint256 balanceRay;
    uint256 lastUpdateTimestamp;
    uint256 sourceChainTimestamp;
    uint256 sourceChainBlockNumber;
    bool isStale;
  }

  error InvalidChainId(uint256 chainId);
  error InvalidEarningChainStateVersion(uint256 expected, uint256 actual);
  error InvalidParameter();
  error InvalidSnapshotChainId(uint256 expected, uint256 actual);
  error ZeroAddress();

  function getChainBalance(
    uint256 chainId
  ) external view returns (IChainBalanceOracleAdapter.ChainBalance memory);
}
