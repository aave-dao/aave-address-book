// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault SlippageCoverageVault. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod, Ethereum and Arbitrum).
interface ISlippageCoverageVault {
  struct Window {
    uint64 windowStart;
    uint64 windowSeconds;
    uint128 consumed;
    uint128 cap;
  }

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error AlreadyDisabled();
  error AlreadyEnabled();
  error ExceedsPerTxCap();
  error ExceedsWindowCap();
  error InvalidParameter();
  error OnlyBeneficiary();
  error ReentrancyGuardReentrantCall();
  error SafeERC20FailedOperation(address token);
  error WindowNotConfigured();
  error ZeroAddress();
  error ZeroAmount();

  event AuthorityUpdated(address authority);
  event CoverageFunded(address indexed asset, address indexed from, uint256 amount);
  event CoveragePulled(address indexed asset, uint256 amount, bool overrideMode);
  event MaxSlippageBpsSet(uint16 oldBps, uint16 newBps);
  event OverrideMaxSlippageBpsSet(uint16 oldBps, uint16 newBps);
  event OverrideModeSet(bool enabled);
  event PullCapPerTxLowered(address indexed asset, uint256 oldCap, uint256 newCap);
  event PullCapPerTxRaised(address indexed asset, uint256 oldCap, uint256 newCap);
  event Swept(address indexed asset, address indexed to, uint256 amount);
  event WindowCapLowered(address indexed asset, uint256 oldCap, uint256 newCap);
  event WindowCapRaised(address indexed asset, uint256 oldCap, uint256 newCap);
  event WindowSecondsLowered(
    address indexed asset,
    uint64 oldWindowSeconds,
    uint64 newWindowSeconds
  );
  event WindowSecondsRaised(
    address indexed asset,
    uint64 oldWindowSeconds,
    uint64 newWindowSeconds
  );

  function authority() external view returns (address);
  function disableOverrideMode() external;
  function enableOverrideMode() external;
  function fundCoverage(address asset, uint256 amount) external;
  function getBeneficiary() external view returns (address);
  function getEffectiveMaxSlippageBps() external view returns (uint16);
  function getMaxSlippageBps() external view returns (uint16);
  function getOverrideMaxSlippageBps() external view returns (uint16);
  function getOverrideMode() external view returns (bool);
  function getPullCapPerTx(address asset) external view returns (uint256);
  function getWindow(address asset) external view returns (Window memory);
  function isConsumingScheduledOp() external view returns (bytes4);
  function lowerPullCapPerTx(address asset, uint256 newCap) external;
  function lowerWindowCap(address asset, uint256 newCap) external;
  function lowerWindowSeconds(address asset, uint64 newWindowSeconds) external;
  function multicall(bytes[] memory data) external returns (bytes[] memory);
  function pullCoverage(address asset, uint256 amount) external;
  function raisePullCapPerTx(address asset, uint256 newCap) external;
  function raiseWindowCap(address asset, uint256 newCap) external;
  function raiseWindowSeconds(address asset, uint64 newWindowSeconds) external;
  function reimburseCoverage(address asset, uint256 amount) external;
  function setAuthority(address newAuthority) external;
  function setMaxSlippageBps(uint16 newBps) external;
  function setOverrideMaxSlippageBps(uint16 newBps) external;
  function sweep(address asset, uint256 amount, address to) external;
}
