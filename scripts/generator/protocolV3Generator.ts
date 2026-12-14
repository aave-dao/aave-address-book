import {Effect, FileSystem} from 'effect';
import {Rpc} from '@aave-effect/chains';
import {AddressInfo, PoolConfig, ReserveData} from 'scripts/configs/types';
import {
  generateJsConstants,
  generateJsObject,
  generateSolidityConstants,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';
import {generateAssetsLibrary} from 'scripts/generator/assetsLibraryGenerator';
import {fetchPoolAddresses} from 'scripts/generator/protocol-v3-generator/fetchPoolAddresses';
import {fetchExternalPoolLibraries} from 'scripts/generator/protocol-v3-generator/fetchExternalPoolLibraries';
import {fetchEModes, generateEmodeLibrary} from 'scripts/generator/protocol-v3-generator/fetchEModes';
import {fetchTokens, inferAdditionalTokenInfo} from 'scripts/generator/protocol-v3-generator/fetchTokens';

export interface PoolV3Addresses {
  POOL_ADDRESSES_PROVIDER: AddressInfo;
  POOL: AddressInfo;
  POOL_IMPL: AddressInfo;
  AAVE_PROTOCOL_DATA_PROVIDER: AddressInfo;
  POOL_CONFIGURATOR: AddressInfo;
  POOL_CONFIGURATOR_IMPL: AddressInfo;
  ORACLE: AddressInfo;
  PRICE_ORACLE_SENTINEL: AddressInfo;
  ACL_ADMIN: AddressInfo;
  ACL_MANAGER: AddressInfo;
  COLLECTOR: AddressInfo;
  EMISSION_MANAGER: AddressInfo;
  DEFAULT_INCENTIVES_CONTROLLER: AddressInfo;
  DEFAULT_A_TOKEN_IMPL: AddressInfo;
  DEFAULT_VARIABLE_DEBT_TOKEN_IMPL: AddressInfo;
  reservesData: ReserveData[];
  externalLibraries: null | Record<string, AddressInfo>;
}

function generateExternalLibraries(
  chainId: number,
  libraries: Record<string, AddressInfo>,
  libraryName: string,
) {
  return {
    solidity: wrapIntoSolidityLibrary(
      generateSolidityConstants({
        chainId,
        addresses: libraries,
      }),
      libraryName,
    ),
    js: `export const EXTERNAL_LIBRARIES = ${generateJsObject(libraries)} as const;\n`,
  };
}

export const generateProtocolV3Library = Effect.fn('generateProtocolV3Library')(function* (
  poolConfig: PoolConfig,
) {
  const fs = yield* FileSystem.FileSystem;
  const client = yield* (yield* Rpc).client(poolConfig.chainId);
  const poolAddresses = yield* fetchPoolAddresses(client, poolConfig);
  const reservesData = yield* fetchTokens(client, poolConfig, poolAddresses);
  const additionalTokenInfo = yield* inferAdditionalTokenInfo(client, poolConfig, reservesData);
  const name = `AaveV3${poolConfig.name}`;

  // generate main library
  yield* fs.writeFileString(
    `./src/${name}.sol`,
    prefixWithGeneratedWarning(
      prefixWithPragma(
        `import {IPoolAddressesProvider, IPool, IPoolConfigurator, IAaveOracle, IPoolDataProvider, IACLManager, ICollector} from './AaveV3.sol';\n` +
          wrapIntoSolidityLibrary(
            generateSolidityConstants({
              chainId: poolConfig.chainId,
              addresses: {
                ...poolAddresses,
                ...additionalTokenInfo,
                ...poolConfig.additionalAddresses,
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
        chainId: poolConfig.chainId,
        addresses: {
          ...poolAddresses,
          ...additionalTokenInfo,
          ...poolConfig.additionalAddresses,
          CHAIN_ID: {value: poolConfig.chainId, type: 'uint256'},
        },
      }).join('\n'),
    ),
  );

  // generate assets library
  const assetsLibraryName = name + 'Assets';
  const assetsLibrary = generateAssetsLibrary(poolConfig.chainId, reservesData, assetsLibraryName);
  yield* fs.writeFileString(`./src/${name}.sol`, assetsLibrary.solidity, {flag: 'a'});
  yield* fs.writeFileString(`./src/ts/${name}.ts`, assetsLibrary.js, {flag: 'a'});

  // can fail due to pre 3.2 deployments
  yield* fetchEModes(client, poolAddresses.POOL.value, reservesData).pipe(
    Effect.flatMap((eModes) => {
      const eModesLibrary = generateEmodeLibrary(poolConfig.chainId, eModes, name + 'EModes');
      return Effect.andThen(
        fs.writeFileString(`./src/${name}.sol`, eModesLibrary.solidity, {flag: 'a'}),
        fs.writeFileString(`./src/ts/${name}.ts`, eModesLibrary.js, {flag: 'a'}),
      );
    }),
    Effect.catchTag('RpcError', (error) => Effect.log(error.message)),
  );

  // can fail due to pre 3.1 deployments
  yield* fetchExternalPoolLibraries(client, poolAddresses.POOL.value).pipe(
    Effect.flatMap((libraries) => {
      const externalLibrary = generateExternalLibraries(
        poolConfig.chainId,
        libraries,
        name + 'ExternalLibraries',
      );
      return Effect.andThen(
        fs.writeFileString(`./src/${name}.sol`, externalLibrary.solidity, {flag: 'a'}),
        fs.writeFileString(`./src/ts/${name}.ts`, externalLibrary.js, {flag: 'a'}),
      );
    }),
    Effect.catchTag('RpcError', (error) => Effect.log(error.message)),
  );

  return {
    pool: poolAddresses.POOL.value,
    name,
    reservesData,
    chainId: poolConfig.chainId,
    networkAddresses: {
      POOL_ADDRESSES_PROVIDER: poolAddresses.POOL_ADDRESSES_PROVIDER,
      ACL_MANAGER: poolAddresses.ACL_MANAGER,
      ACL_ADMIN: poolAddresses.ACL_ADMIN,
      COLLECTOR: additionalTokenInfo.COLLECTOR,
    },
    js: [`export * as ${name} from './${name}';`],
  };
});
