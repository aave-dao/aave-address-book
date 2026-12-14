import {schema} from '@uniswap/token-lists';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import {Effect, FileSystem, Schema} from 'effect';
import {ReserveData, UmbrellaStakeData} from 'scripts/configs/types';
import {cwd} from 'process';
import {join} from 'path';
import prettier from 'prettier';
import {Address, getContract, Hex, zeroAddress} from 'viem';
import {Rpc, rpcCall} from '@aave-effect/chains';
import {IERC20Metadata_ABI} from '@aave-effect/evm';
import {IStataTokenV2_ABI} from '@aave-effect/aave';
import {getSymbolUri, getUmbrellaStkVariant, VARIANT} from 'scripts/generator/svgUtils';
import {chainById, getTokenSymbol} from 'scripts/generator/utils';
import {GeneratorError} from 'scripts/errors';

const TAGS = {
  underlying: 'underlying',
  aaveV2: 'aaveV2',
  aTokenV2: 'aTokenV2',
  aaveV3: 'aaveV3',
  aTokenV3: 'aTokenV3',
  staticAToken: 'staticAT',
  stataToken: 'stataToken',
  umbrellaStkToken: 'uStkToken',
} as const;

type ReserveTokenListParams = {
  name: string;
  pool: Hex;
  chainId: number;
  reservesData: ReserveData[];
};

type UmbrellaTokenListParams = {
  name: string;
  chainId: number;
  umbrella: Hex;
  umbrellaStakeData: UmbrellaStakeData[];
};

const TokenInfo = Schema.Struct({
  chainId: Schema.Number,
  address: Schema.String,
  name: Schema.String,
  decimals: Schema.Number,
  symbol: Schema.String,
  tags: Schema.Array(Schema.String),
  logoURI: Schema.optional(Schema.String),
  extensions: Schema.optional(Schema.Record(Schema.String, Schema.String)),
});
type TokenInfo = typeof TokenInfo.Type;

const CachedTokenList = Schema.fromJsonString(
  Schema.Struct({
    tokens: Schema.Array(TokenInfo),
    version: Schema.optional(
      Schema.Struct({major: Schema.Number, minor: Schema.Number, patch: Schema.Number}),
    ),
    timestamp: Schema.optional(Schema.String),
  }),
);

function findInList(tokens: ReadonlyArray<TokenInfo>, address: Address, chainId: number) {
  return tokens.find((x) => x.address === address && x.chainId === chainId);
}

export const generateTokenList = Effect.fn('generateTokenList')(function* (
  tokenSources: (ReserveTokenListParams | UmbrellaTokenListParams)[],
) {
  const fs = yield* FileSystem.FileSystem;
  const rpc = yield* Rpc;
  const path = join(cwd(), 'tokenlist.json');
  const cachedList = (yield* fs.exists(path))
    ? yield* fs.readFileString(path).pipe(Effect.flatMap(Schema.decodeUnknownEffect(CachedTokenList)))
    : {tokens: [], version: undefined, timestamp: undefined};

  const tokens: TokenInfo[] = [];

  for (const source of tokenSources) {
    const chainId = source.chainId;
    if (chainById(chainId).testnet) continue;
    const client = yield* rpc.client(chainId);

    const addToken = Effect.fnUntraced(function* (
      token: Address,
      variant: VARIANT,
      tags: string[],
      dataItem: ReserveData | UmbrellaStakeData,
      extensions?: Record<string, string>,
    ) {
      const alreadyInList = findInList(tokens, token, chainId);
      if (alreadyInList) return;
      const cache = findInList(cachedList.tokens, token, chainId);

      const erc20 = getContract({abi: IERC20Metadata_ABI, address: token, client}).read;
      const [name, symbol] = cache
        ? [cache.name, cache.symbol]
        : token == '0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2'
          ? ['Maker', 'MKR']
          : yield* Effect.all(
              [
                rpcCall(`name of ${token}`, () => erc20.name()),
                rpcCall(`symbol of ${token}`, () => erc20.symbol()),
              ],
              {concurrency: 'unbounded'},
            );

      let reserveSymbol = dataItem.symbol;
      if (variant == VARIANT.UMBRELLA_STAKE_TOKEN) {
        reserveSymbol = yield* getTokenSymbol(client, dataItem.UNDERLYING);
      } else if (variant == VARIANT.UMBRELLA_STAKE_STATA_TOKEN) {
        const stataToken = yield* rpcCall(`asset of ${dataItem.UNDERLYING}`, () =>
          getContract({abi: IStataTokenV2_ABI, address: dataItem.UNDERLYING, client}).read.asset(),
        );
        reserveSymbol = yield* getTokenSymbol(client, stataToken);
      }
      const symbolUri = getSymbolUri(reserveSymbol, variant);

      tokens.push({
        chainId: chainId,
        address: token,
        name,
        decimals: dataItem.decimals,
        symbol: symbol,
        tags,
        ...(symbolUri ? {logoURI: symbolUri} : {}),
        ...(extensions ? {extensions} : {}),
      });
    });

    if ('reservesData' in source && source.reservesData) {
      const {reservesData, name: poolName} = source;
      for (const reserve of reservesData) {
        yield* addToken(reserve.UNDERLYING, VARIANT.UNDERLYING, [TAGS.underlying], reserve);
        yield* addToken(
          reserve.A_TOKEN,
          VARIANT.A_TOKEN,
          /V2/.test(poolName) ? [TAGS.aTokenV2, TAGS.aaveV2] : [TAGS.aTokenV3, TAGS.aaveV3],
          reserve,
          {pool: source.pool, underlying: reserve.UNDERLYING},
        );
        if (reserve.STATIC_A_TOKEN && reserve.STATIC_A_TOKEN != zeroAddress)
          yield* addToken(
            reserve.STATIC_A_TOKEN,
            VARIANT.STATIC_A_TOKEN,
            [/V2/.test(poolName) ? TAGS.aaveV3 : TAGS.aaveV3, TAGS.staticAToken],
            reserve,
            {
              pool: source.pool,
              underlying: reserve.UNDERLYING,
              underlyingAToken: reserve.A_TOKEN,
            },
          );
        if (reserve.STATA_TOKEN && reserve.STATA_TOKEN != zeroAddress)
          yield* addToken(
            reserve.STATA_TOKEN,
            VARIANT.STATA_TOKEN,
            [/V2/.test(poolName) ? TAGS.aaveV3 : TAGS.aaveV3, TAGS.stataToken],
            reserve,
            {
              pool: source.pool,
              underlying: reserve.UNDERLYING,
              underlyingAToken: reserve.A_TOKEN,
            },
          );
      }
    }
    if ('umbrellaStakeData' in source && source.umbrellaStakeData) {
      const {umbrellaStakeData, umbrella} = source;
      for (const stakeData of umbrellaStakeData) {
        yield* addToken(
          stakeData.STAKE_TOKEN,
          getUmbrellaStkVariant(stakeData.symbol),
          [TAGS.umbrellaStkToken],
          stakeData,
          {underlying: stakeData.UNDERLYING, umbrella},
        );
      }
    }
  }

  const tokenList = {
    name: 'Aave token list',
    logoURI: 'https://raw.githubusercontent.com/bgd-labs/web3-icons/main/icons/full/aave.svg',
    keywords: ['audited', 'verified', 'aave'],

    tags: {
      [TAGS.underlying]: {
        name: 'underlyingAsset',
        description: 'Tokens that are used as underlying assets in the Aave protocol',
      },
      [TAGS.aaveV2]: {
        name: 'Aave V2',
        description: 'Tokens related to aave v2',
      },
      [TAGS.aaveV3]: {
        name: 'Aave V3',
        description: 'Tokens related to aave v3',
      },
      [TAGS.aTokenV2]: {
        name: 'aToken V2',
        description: 'Tokens that earn interest on the Aave Protocol V2',
      },
      [TAGS.aTokenV3]: {
        name: 'aToken V3',
        description: 'Tokens that earn interest on the Aave Protocol V3',
      },
      [TAGS.stataToken]: {
        name: 'stata token',
        description: 'Tokens that are wrapped into a 4626 Vault',
      },
      [TAGS.staticAToken]: {
        name: 'static a token',
        description: 'Tokens that are wrapped into a 4626 Vault',
      },
      [TAGS.umbrellaStkToken]: {
        name: 'umbrella stake token',
        description: 'New version of the Aave Safety Module stk tokens, used on Umbrella',
      },
    },
    tokens,
    version: cachedList.version,
    timestamp: cachedList.timestamp,
  };

  if (JSON.stringify(cachedList.tokens) !== JSON.stringify(tokens)) {
    tokenList.version = {
      major: 3,
      minor: 0,
      patch: cachedList.version?.patch != undefined ? cachedList.version.patch + 1 : 0,
    };
    tokenList.timestamp = new Date().toISOString();
  }

  const ajv = new Ajv({allErrors: true, verbose: true});
  addFormats(ajv);
  const validator = ajv.compile(schema);
  validator(tokenList);

  const formatted = yield* Effect.tryPromise({
    try: () => prettier.format(JSON.stringify(tokenList), {filepath: path}),
    catch: (cause) => new GeneratorError({message: `formatting tokenlist: ${cause}`}),
  });
  yield* fs.writeFileString(path, formatted);

  const errors = (validator.errors ?? []).filter((error) => error.keyword !== 'maxLength');
  if (errors.length > 0) {
    yield* Effect.logError(validator.errors);
    return yield* Effect.fail(new GeneratorError({message: 'error creating tokenlist'}));
  }
  return {
    js: [],
  };
});
