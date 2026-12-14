import {Effect} from 'effect';
import {Address, Client, getContract, parseAbi, zeroAddress} from 'viem';
import {rpcCall} from '@aave-effect/chains';
import {IAaveOracle_ABI} from '@aave-effect/aave';
import {IERC20Metadata_ABI} from '@aave-effect/evm';
import {fetchPoolAddresses} from 'scripts/generator/protocol-v2-generator/fetchPoolAddresses';
import {ILendingPool_ABI} from 'src/ts/abis/ILendingPool';
import {ReserveData} from 'scripts/configs/types';

const A_TOKEN_V2_ABI = parseAbi([
  'function getIncentivesController() view returns (address)',
  'function RESERVE_TREASURY_ADDRESS() view returns (address)',
]);
const INCENTIVES_CONTROLLER_ABI = parseAbi(['function EMISSION_MANAGER() view returns (address)']);
const MKR = '0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2';

type PoolAddresses = Effect.Success<ReturnType<typeof fetchPoolAddresses>>;

export const fetchTokens = Effect.fn('fetchTokensV2')(function* (
  client: Client,
  poolAddresses: PoolAddresses,
) {
  const pool = getContract({address: poolAddresses.POOL.value, abi: ILendingPool_ABI, client}).read;
  const oracle = getContract({
    address: poolAddresses.ORACLE.value,
    abi: IAaveOracle_ABI,
    client,
  }).read;
  const reserves = yield* rpcCall('getReservesList', () => pool.getReservesList());
  return yield* Effect.forEach(
    reserves,
    (reserve) => {
      const erc20 = getContract({address: reserve, abi: IERC20Metadata_ABI, client}).read;
      return Effect.all(
        [
          rpcCall(`getReserveData ${reserve}`, () => pool.getReserveData([reserve])),
          reserve === MKR
            ? Effect.succeed('MKR')
            : rpcCall(`symbol of ${reserve}`, () => erc20.symbol()),
          rpcCall(`decimals of ${reserve}`, () => erc20.decimals()),
          rpcCall(`getSourceOfAsset ${reserve}`, () => oracle.getSourceOfAsset([reserve])),
        ],
        {concurrency: 'unbounded'},
      ).pipe(
        Effect.map(
          ([data, symbol, decimals, source]): ReserveData => ({
            symbol,
            decimals,
            id: data.id,
            UNDERLYING: reserve,
            A_TOKEN: data.aTokenAddress,
            V_TOKEN: data.variableDebtTokenAddress,
            INTEREST_RATE_STRATEGY: data.interestRateStrategyAddress,
            ORACLE: source,
          }),
        ),
      );
    },
    {concurrency: 'unbounded'},
  );
});

export const inferAdditionalTokenInfo = Effect.fn('inferAdditionalTokenInfoV2')(function* (
  client: Client,
  reservesData: ReserveData[],
) {
  if (reservesData.length === 0) return undefined;
  const aToken = getContract({address: reservesData[0].A_TOKEN, abi: A_TOKEN_V2_ABI, client}).read;
  const DEFAULT_INCENTIVES_CONTROLLER = yield* rpcCall('getIncentivesController', () =>
    aToken.getIncentivesController(),
  );
  const COLLECTOR = yield* rpcCall('RESERVE_TREASURY_ADDRESS', () =>
    aToken.RESERVE_TREASURY_ADDRESS(),
  );
  const EMISSION_MANAGER: Address = yield* rpcCall('EMISSION_MANAGER', () =>
    getContract({
      address: DEFAULT_INCENTIVES_CONTROLLER,
      abi: INCENTIVES_CONTROLLER_ABI,
      client,
    }).read.EMISSION_MANAGER(),
  ).pipe(
    Effect.catch(() =>
      Effect.as(Effect.log('old version of incentives controller deployed'), zeroAddress),
    ),
  );

  return {
    COLLECTOR: {value: COLLECTOR, type: 'ICollector'},
    DEFAULT_INCENTIVES_CONTROLLER,
    EMISSION_MANAGER,
  };
});
