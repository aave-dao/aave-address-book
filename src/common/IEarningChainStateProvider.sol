// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

interface IEarningChainStateProvider {
  error InvalidInitialization();
  error NotInitializing();
  error ZeroAddress();

  event Initialized(uint64 version);

  function getState() external view returns (bytes memory);
}
