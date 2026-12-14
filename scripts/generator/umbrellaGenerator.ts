import {Effect, FileSystem} from 'effect';
import {Client, getContract} from 'viem';
import {Rpc, rpcCall} from '@aave-effect/chains';
import {IUmbrella_ABI} from '@aave-effect/aave';
import {
  generateJsConstants,
  generateSolidityConstants,
  getImplementation,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';
import {generateUmbrellaStakeAssetsLibrary} from 'scripts/generator/assetsLibraryGenerator';
import {AddressInfo, Addresses, UmbrellaConfig, UmbrellaStakeData} from 'scripts/configs/types';
import {IUmbrellaStakeToken_ABI} from 'src/ts/abis/IUmbrellaStakeToken';
import {fetchV3ExecutorAddresses} from 'scripts/generator/governanceV3Generator';

export interface UmbrellaAddresses {
  UMBRELLA: AddressInfo;
  UMBRELLA_IMPL: AddressInfo;
  UMBRELLA_STAKE_IMPL: AddressInfo;
  UMBRELLA_REWARDS_CONTROLLER: AddressInfo;
  UMBRELLA_REWARDS_CONTROLLER_IMPL: AddressInfo;
  UMBRELLA_BATCH_HELPER?: AddressInfo;
  UMBRELLA_CONFIG_ENGINE?: AddressInfo;
  DATA_AGGREGATION_HELPER?: AddressInfo;
  externalLibraries: null | Record<string, AddressInfo>;
}

const fetchUmbrellaStakeTokens = Effect.fn('fetchUmbrellaStakeTokens')(function* (
  client: Client,
  umbrellaConfig: UmbrellaConfig,
) {
  const stakeTokens = yield* rpcCall('getStkTokens', () =>
    getContract({address: umbrellaConfig.UMBRELLA, abi: IUmbrella_ABI, client}).read.getStkTokens(),
  );
  return yield* Effect.forEach(
    stakeTokens,
    (stakeToken) => {
      const token = getContract({address: stakeToken, abi: IUmbrellaStakeToken_ABI, client}).read;
      return Effect.all(
        [
          rpcCall(`symbol of ${stakeToken}`, () => token.symbol()),
          rpcCall(`decimals of ${stakeToken}`, () => token.decimals()),
          rpcCall(`asset of ${stakeToken}`, () => token.asset()),
        ],
        {concurrency: 'unbounded'},
      ).pipe(
        Effect.map(
          ([symbol, decimals, underlying]): UmbrellaStakeData => ({
            STAKE_TOKEN: stakeToken,
            UNDERLYING: underlying,
            symbol,
            decimals,
          }),
        ),
      );
    },
    {concurrency: 'unbounded'},
  );
});

const fetchUmbrellaAddresses = Effect.fn('fetchUmbrellaAddresses')(function* (
  client: Client,
  umbrellaConfig: UmbrellaConfig,
) {
  const UMBRELLA_STAKE_TOKEN_IMPL = yield* rpcCall('UMBRELLA_STAKE_TOKEN_IMPL', () =>
    getContract({
      address: umbrellaConfig.UMBRELLA,
      abi: IUmbrella_ABI,
      client,
    }).read.UMBRELLA_STAKE_TOKEN_IMPL(),
  );
  const UMBRELLA_REWARDS_CONTROLLER = yield* rpcCall('REWARDS_CONTROLLER', () =>
    getContract({
      address: UMBRELLA_STAKE_TOKEN_IMPL,
      abi: IUmbrellaStakeToken_ABI,
      client,
    }).read.REWARDS_CONTROLLER(),
  );
  const [UMBRELLA_IMPL, UMBRELLA_REWARDS_CONTROLLER_IMPL] = yield* Effect.all(
    [
      getImplementation(client, umbrellaConfig.UMBRELLA),
      getImplementation(client, UMBRELLA_REWARDS_CONTROLLER),
    ],
    {concurrency: 'unbounded'},
  );

  let addresses: Addresses = {
    UMBRELLA: {
      value: umbrellaConfig.UMBRELLA,
      type: 'IUmbrella',
    },
    UMBRELLA_IMPL,
    UMBRELLA_STAKE_TOKEN_IMPL,
    UMBRELLA_REWARDS_CONTROLLER,
    UMBRELLA_REWARDS_CONTROLLER_IMPL,
  };

  const permissionedPayloadsController =
    umbrellaConfig.additionalAddresses?.PERMISSIONED_PAYLOADS_CONTROLLER;
  if (permissionedPayloadsController) {
    const executors = yield* fetchV3ExecutorAddresses(client, permissionedPayloadsController);
    addresses = {
      ...addresses,
      PERMISSIONED_PAYLOADS_CONTROLLER: {
        value: permissionedPayloadsController,
        type: 'IPayloadsControllerCore',
      },
      PERMISSIONED_PAYLOADS_CONTROLLER_EXECUTOR: executors.EXECUTOR_LVL_1,
    };
  }
  return addresses;
});

export const generateUmbrellaLibrary = Effect.fn('generateUmbrellaLibrary')(function* (
  umbrellaConfig: UmbrellaConfig,
) {
  const fs = yield* FileSystem.FileSystem;
  const client = yield* (yield* Rpc).client(umbrellaConfig.chainId);
  const umbrellaAddresses = yield* fetchUmbrellaAddresses(client, umbrellaConfig);
  const umbrellaStakeTokens = yield* fetchUmbrellaStakeTokens(client, umbrellaConfig);
  const name = `Umbrella${umbrellaConfig.name}`;

  // generate main library
  yield* fs.writeFileString(
    `./src/${name}.sol`,
    prefixWithGeneratedWarning(
      prefixWithPragma(
        `import {IUmbrella} from './common/IUmbrella.sol';\n` +
          `import {IUmbrellaStakeToken} from './common/IUmbrellaStakeToken.sol';\n\n` +
          wrapIntoSolidityLibrary(
            generateSolidityConstants({
              chainId: umbrellaConfig.chainId,
              addresses: {
                ...umbrellaAddresses,
                ...umbrellaConfig.additionalAddresses,
              },
            }),
            name,
          ),
      ),
    ),
  );
  yield* fs.writeFileString(
    `./src/ts/${name}.ts`,
    prefixWithGeneratedWarning(
      generateJsConstants({
        chainId: umbrellaConfig.chainId,
        addresses: {
          ...umbrellaAddresses,
          ...umbrellaConfig.additionalAddresses,
          CHAIN_ID: {value: umbrellaConfig.chainId, type: 'uint256'},
        },
      }).join('\n'),
    ),
  );

  // generate umbrella stake assets library
  const assetsLibraryName = name + 'Assets';
  const assetsLibrary = generateUmbrellaStakeAssetsLibrary(
    umbrellaConfig.chainId,
    umbrellaStakeTokens,
    assetsLibraryName,
  );
  yield* fs.writeFileString(`./src/${name}.sol`, assetsLibrary.solidity, {flag: 'a'});
  yield* fs.writeFileString(`./src/ts/${name}.ts`, assetsLibrary.js, {flag: 'a'});

  return {
    umbrella: umbrellaConfig.UMBRELLA,
    name,
    umbrellaStakeData: umbrellaStakeTokens,
    chainId: umbrellaConfig.chainId,
    js: [`export * as ${name} from './${name}';`],
  };
});
