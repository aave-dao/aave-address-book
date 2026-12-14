import {Effect} from 'effect';
import {Client, getContract} from 'viem';
import {rpcCall} from '@aave-effect/chains';
import {IAToken_ABI, IAaveOracle_ABI, IPool_ABI, IStataTokenFactory_ABI} from '@aave-effect/aave';
import {IERC20Metadata_ABI} from '@aave-effect/evm';
import {IStaticATokenFactory_ABI} from 'src/ts/abis/IStaticATokenFactory';
import {PoolConfig, ReserveData} from 'scripts/configs/types';
import {fetchPoolAddresses} from 'scripts/generator/protocol-v3-generator/fetchPoolAddresses';
import {addressOrZero, getImplementation} from 'scripts/generator/utils';

const MKR = '0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2';

type PoolAddresses = Effect.Success<ReturnType<typeof fetchPoolAddresses>>;

export const fetchTokens = Effect.fn('fetchTokensV3')(function* (
  client: Client,
  poolConfig: PoolConfig,
  poolAddresses: PoolAddresses,
) {
  const {LEGACY_STATIC_A_TOKEN_FACTORY, STATA_FACTORY} = poolConfig.additionalAddresses;
  const staticATokenFactory = LEGACY_STATIC_A_TOKEN_FACTORY
    ? getContract({address: LEGACY_STATIC_A_TOKEN_FACTORY, abi: IStaticATokenFactory_ABI, client})
        .read
    : null;
  const stataTokenFactory = STATA_FACTORY
    ? getContract({address: STATA_FACTORY, abi: IStataTokenFactory_ABI, client}).read
    : null;
  const pool = getContract({address: poolAddresses.POOL.value, abi: IPool_ABI, client}).read;
  const oracle = getContract({
    address: poolAddresses.ORACLE.value,
    abi: IAaveOracle_ABI,
    client,
  }).read;

  const reserves = yield* rpcCall('getReservesList', () => pool.getReservesList());
  return yield* Effect.forEach(
    reserves,
    Effect.fnUntraced(function* (reserve) {
      const erc20 = getContract({address: reserve, abi: IERC20Metadata_ABI, client}).read;
      const [data, symbol, decimals, source] = yield* Effect.all(
        [
          rpcCall(`getReserveData ${reserve}`, () => pool.getReserveData([reserve])),
          reserve === MKR
            ? Effect.succeed('MKR')
            : rpcCall(`symbol of ${reserve}`, () => erc20.symbol()),
          rpcCall(`decimals of ${reserve}`, () => erc20.decimals()),
          rpcCall(`getSourceOfAsset ${reserve}`, () => oracle.getSourceOfAsset([reserve])),
        ],
        {concurrency: 'unbounded'},
      );
      const result: ReserveData = {
        symbol,
        decimals,
        id: data.id,
        UNDERLYING: reserve,
        A_TOKEN: data.aTokenAddress,
        V_TOKEN: data.variableDebtTokenAddress,
        INTEREST_RATE_STRATEGY: data.interestRateStrategyAddress,
        ORACLE: source,
      };
      if (staticATokenFactory)
        result.STATIC_A_TOKEN = yield* rpcCall(`getStaticAToken ${reserve}`, () =>
          staticATokenFactory.getStaticAToken([reserve]),
        );
      if (stataTokenFactory)
        result.STATA_TOKEN = yield* rpcCall(`getStataToken ${reserve}`, () =>
          stataTokenFactory.getStataToken([reserve]),
        );
      return result;
    }),
    {concurrency: 'unbounded'},
  );
});

export const inferAdditionalTokenInfo = Effect.fn('inferAdditionalTokenInfoV3')(function* (
  client: Client,
  poolConfig: PoolConfig,
  reservesData: ReserveData[],
) {
  if (reservesData.length > 0) {
    const aToken = getContract({address: reservesData[0].A_TOKEN, abi: IAToken_ABI, client}).read;
    const [COLLECTOR, DEFAULT_A_TOKEN_IMPL, DEFAULT_VARIABLE_DEBT_TOKEN_IMPL] = yield* Effect.all(
      [
        rpcCall('RESERVE_TREASURY_ADDRESS', () => aToken.RESERVE_TREASURY_ADDRESS()),
        getImplementation(client, reservesData[0].A_TOKEN),
        getImplementation(client, reservesData[0].V_TOKEN),
      ],
      {concurrency: 'unbounded'},
    );
    return {
      COLLECTOR: {value: COLLECTOR, type: 'ICollector'},
      DEFAULT_A_TOKEN_IMPL,
      DEFAULT_VARIABLE_DEBT_TOKEN_IMPL,
    };
  }
  return {
    COLLECTOR: {value: addressOrZero(poolConfig.initial?.COLLECTOR), type: 'ICollector'},
    DEFAULT_A_TOKEN_IMPL_REV_1: addressOrZero(poolConfig.initial?.DEFAULT_A_TOKEN_IMPL),
    DEFAULT_VARIABLE_DEBT_TOKEN_IMPL_REV_1: addressOrZero(
      poolConfig.initial?.DEFAULT_VARIABLE_DEBT_TOKEN_IMPL,
    ),
  };
});
