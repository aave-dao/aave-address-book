import {Effect} from 'effect';
import {Address, Client, getContract, zeroAddress} from 'viem';
import {rpcCall} from '@aave-effect/chains';
import {IPoolAddressesProvider_ABI, IRewardsController_ABI} from '@aave-effect/aave';
import {PoolConfig} from 'scripts/configs/types';
import {getImplementation} from 'scripts/generator/utils';

export const fetchPoolAddresses = Effect.fn('fetchPoolAddressesV3')(function* (
  client: Client,
  poolConfig: PoolConfig,
) {
  const provider = getContract({
    address: poolConfig.POOL_ADDRESSES_PROVIDER,
    abi: IPoolAddressesProvider_ABI,
    client,
  }).read;

  const [
    POOL,
    POOL_CONFIGURATOR,
    ORACLE,
    PRICE_ORACLE_SENTINEL,
    ACL_ADMIN,
    ACL_MANAGER,
    AAVE_PROTOCOL_DATA_PROVIDER,
  ] = yield* Effect.all(
    [
      rpcCall('getPool', () => provider.getPool()),
      rpcCall('getPoolConfigurator', () => provider.getPoolConfigurator()),
      rpcCall('getPriceOracle', () => provider.getPriceOracle()),
      rpcCall('getPriceOracleSentinel', () => provider.getPriceOracleSentinel()),
      rpcCall('getACLAdmin', () => provider.getACLAdmin()),
      rpcCall('getACLManager', () => provider.getACLManager()),
      rpcCall('getPoolDataProvider', () => provider.getPoolDataProvider()),
    ],
    {concurrency: 'unbounded'},
  );

  const [POOL_IMPL, POOL_CONFIGURATOR_IMPL, DEFAULT_INCENTIVES_CONTROLLER] = yield* Effect.all(
    [
      getImplementation(client, POOL),
      getImplementation(client, POOL_CONFIGURATOR),
      rpcCall('getAddress INCENTIVES_CONTROLLER', () =>
        provider.getAddress(['0x703c2c8634bed68d98c029c18f310e7f7ec0e5d6342c590190b3cb8b3ba54532']),
      ),
    ],
    {concurrency: 'unbounded'},
  );

  const EMISSION_MANAGER: Address = yield* rpcCall('getEmissionManager', () =>
    getContract({
      address: DEFAULT_INCENTIVES_CONTROLLER,
      abi: IRewardsController_ABI,
      client,
    }).read.getEmissionManager(),
  ).pipe(
    Effect.catch(() =>
      Effect.as(
        Effect.log(`old version of incentives controller deployed on ${poolConfig.name}`),
        zeroAddress,
      ),
    ),
  );

  return {
    POOL_ADDRESSES_PROVIDER: {
      value: poolConfig.POOL_ADDRESSES_PROVIDER,
      type: 'IPoolAddressesProvider',
    },
    POOL: {value: POOL, type: 'IPool'},
    POOL_CONFIGURATOR: {
      value: POOL_CONFIGURATOR,
      type: 'IPoolConfigurator',
    },
    ORACLE: {
      value: ORACLE,
      type: 'IAaveOracle',
    },
    PRICE_ORACLE_SENTINEL,
    ACL_ADMIN,
    ACL_MANAGER: {value: ACL_MANAGER, type: 'IACLManager'},
    AAVE_PROTOCOL_DATA_PROVIDER: {value: AAVE_PROTOCOL_DATA_PROVIDER, type: 'IPoolDataProvider'},
    POOL_IMPL,
    POOL_CONFIGURATOR_IMPL,
    DEFAULT_INCENTIVES_CONTROLLER,
    EMISSION_MANAGER,
  };
});
