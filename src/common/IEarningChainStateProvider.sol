// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault EarningChainStateProvider. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod; Ethereum only, the earning chain).
interface IEarningChainStateProvider {
  error InvalidInitialization();
  error NotInitializing();
  error ZeroAddress();

  event Initialized(uint64 version);

  function getState() external view returns (bytes memory);
}
