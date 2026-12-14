import {Effect} from 'effect';
import {Client, getContract} from 'viem';
import {rpcCall} from '@aave-effect/chains';
import {PoolConfig} from 'scripts/configs/types';
import {getImplementation} from 'scripts/generator/utils';
import {ILendingPoolAddressesProvider_ABI} from 'src/ts/abis/ILendingPoolAddressesProvider';
import {mainnetAmmV2Pool} from 'scripts/configs/pools/ethereum';

export const fetchPoolAddresses = Effect.fn('fetchPoolAddressesV2')(function* (
  client: Client,
  poolConfig: PoolConfig,
) {
  const provider = getContract({
    address: poolConfig.POOL_ADDRESSES_PROVIDER,
    abi: ILendingPoolAddressesProvider_ABI,
    client,
  }).read;

  const [
    POOL,
    LENDING_RATE_ORACLE,
    POOL_CONFIGURATOR,
    ORACLE,
    POOL_ADMIN,
    EMERGENCY_ADMIN,
    AAVE_PROTOCOL_DATA_PROVIDER,
    LENDING_POOL_COLLATERAL_MANAGER,
  ] = yield* Effect.all(
    [
      rpcCall('getLendingPool', () => provider.getLendingPool()),
      rpcCall('getLendingRateOracle', () => provider.getLendingRateOracle()),
      rpcCall('getLendingPoolConfigurator', () => provider.getLendingPoolConfigurator()),
      rpcCall('getPriceOracle', () => provider.getPriceOracle()),
      rpcCall('getPoolAdmin', () => provider.getPoolAdmin()),
      rpcCall('getEmergencyAdmin', () => provider.getEmergencyAdmin()),
      rpcCall('getAddress', () =>
        provider.getAddress([
          poolConfig.name === mainnetAmmV2Pool.name
            ? '0x1000000000000000000000000000000000000000000000000000000000000000'
            : '0x0100000000000000000000000000000000000000000000000000000000000000',
        ]),
      ),
      rpcCall('getLendingPoolCollateralManager', () => provider.getLendingPoolCollateralManager()),
    ],
    {concurrency: 'unbounded'},
  );

  const [POOL_IMPL, POOL_CONFIGURATOR_IMPL] = yield* Effect.all(
    [getImplementation(client, POOL), getImplementation(client, POOL_CONFIGURATOR)],
    {concurrency: 'unbounded'},
  );

  return {
    POOL_ADDRESSES_PROVIDER: {
      value: poolConfig.POOL_ADDRESSES_PROVIDER,
      type: 'ILendingPoolAddressesProvider',
    },
    POOL: {value: POOL, type: 'ILendingPool'},
    POOL_IMPL,
    POOL_CONFIGURATOR: {
      value: POOL_CONFIGURATOR,
      type: 'ILendingPoolConfigurator',
    },
    POOL_CONFIGURATOR_IMPL,
    ORACLE: {
      value: ORACLE,
      type: 'IAaveOracle',
    },
    LENDING_RATE_ORACLE: {value: LENDING_RATE_ORACLE, type: 'ILendingRateOracle'},
    AAVE_PROTOCOL_DATA_PROVIDER: {
      value: AAVE_PROTOCOL_DATA_PROVIDER,
      type: 'IAaveProtocolDataProvider',
    },
    LENDING_POOL_COLLATERAL_MANAGER,
    POOL_ADMIN,
    EMERGENCY_ADMIN,
  };
});
