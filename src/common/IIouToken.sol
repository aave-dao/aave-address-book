// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Stable Vault IouToken. Generated from the verified ABI of the deployed contract (identical on prod and
// pre-prod, Ethereum and Arbitrum).
interface IIouToken {
  error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed);
  error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed);
  error ERC20InvalidApprover(address approver);
  error ERC20InvalidReceiver(address receiver);
  error ERC20InvalidSender(address sender);
  error ERC20InvalidSpender(address spender);
  error InvalidParameter();
  error OwnableInvalidOwner(address owner);
  error OwnableUnauthorizedAccount(address account);
  error ZeroAddress();

  event Approval(address indexed owner, address indexed spender, uint256 value);
  event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
  event Transfer(address indexed from, address indexed to, uint256 value);

  function allowance(address owner, address spender) external view returns (uint256);
  function approve(address spender, uint256 value) external returns (bool);
  function balanceOf(address account) external view returns (uint256);
  function burn(address from, uint256 amount) external;
  function decimals() external view returns (uint8);
  function lock(address from, uint256 amount) external;
  function mint(address to, uint256 amount) external;
  function name() external view returns (string memory);
  function owner() external view returns (address);
  function renounceOwnership() external;
  function symbol() external view returns (string memory);
  function totalSupply() external view returns (uint256);
  function transfer(address to, uint256 value) external returns (bool);
  function transferFrom(address from, address to, uint256 value) external returns (bool);
  function transferOwnership(address newOwner) external;
}
