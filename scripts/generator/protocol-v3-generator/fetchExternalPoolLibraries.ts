import {Effect} from 'effect';
import {Address, Client, getContract} from 'viem';
import {rpcCall} from '@aave-effect/chains';
import {IPool_ABI} from '@aave-effect/aave';

export const fetchExternalPoolLibraries = (client: Client, poolAddress: Address) => {
  const pool = getContract({address: poolAddress, abi: IPool_ABI, client}).read;
  return Effect.all(
    {
      FLASHLOAN_LOGIC: rpcCall('getFlashLoanLogic', () => pool.getFlashLoanLogic()),
      BORROW_LOGIC: rpcCall('getBorrowLogic', () => pool.getBorrowLogic()),
      LIQUIDATION_LOGIC: rpcCall('getLiquidationLogic', () => pool.getLiquidationLogic()),
      POOL_LOGIC: rpcCall('getPoolLogic', () => pool.getPoolLogic()),
      SUPPLY_LOGIC: rpcCall('getSupplyLogic', () => pool.getSupplyLogic()),
    },
    {concurrency: 'unbounded'},
  );
};
