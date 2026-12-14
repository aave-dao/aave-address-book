// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault AssetRegistry. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod, Ethereum and Arbitrum).
interface IAssetRegistry {
  struct AssetConfig {
    bool depositFromUserAllowed;
    bool depositIntoAllocatorAllowed;
    bool swapInputTokenAllowed;
    bool swapOutputTokenAllowed;
  }

  error AccessManagedInvalidAuthority(address authority);
  error AccessManagedRequiredDelay(address caller, uint32 delay);
  error AccessManagedUnauthorized(address caller);
  error AddressAlreadyWhitelisted();
  error AlreadyDisabled();
  error AlreadyDistrusted();
  error AlreadyEnabled();
  error AlreadyTrusted();
  error AssetNotTrusted(address asset);
  error InvalidAsset(address asset);
  error InvalidInitialization();
  error NotInitializing();
  error UnsupportedAsset(address asset);

  event AssetConfigSet(address asset, IAssetRegistry.AssetConfig config);
  event AssetDistrusted(address asset);
  event AssetTrusted(address asset);
  event AuthorityUpdated(address authority);
  event Initialized(uint64 version);

  function authority() external view returns (address);
  function disableAllocatorDeposits(address asset) external;
  function disableSwapInput(address asset) external;
  function disableSwapOutput(address asset) external;
  function disableUserDeposits(address asset) external;
  function distrustAsset(address asset) external;
  function enableAllocatorDeposits(address asset) external;
  function enableSwapInput(address asset) external;
  function enableSwapOutput(address asset) external;
  function enableUserDeposits(address asset) external;
  function getAssetConfig(address asset) external view returns (IAssetRegistry.AssetConfig memory);
  function getRegisteredAssets() external view returns (address[] memory);
  function getTrustedAssets() external view returns (address[] memory);
  function initialize(address accessManager) external;
  function isAssetRegistered(address asset) external view returns (bool);
  function isAssetTrusted(address asset) external view returns (bool);
  function isConsumingScheduledOp() external view returns (bytes4);
  function isDepositToAllocatorAllowed(address asset) external view returns (bool);
  function isSwapInputAllowed(address asset) external view returns (bool);
  function isSwapOutputAllowed(address asset) external view returns (bool);
  function isUserDepositAllowed(address asset) external view returns (bool);
  function multicall(bytes[] memory data) external returns (bytes[] memory);
  function setAssetConfig(address asset, IAssetRegistry.AssetConfig memory config) external;
  function setAuthority(address newAuthority) external;
  function trustAsset(address asset) external;
}
