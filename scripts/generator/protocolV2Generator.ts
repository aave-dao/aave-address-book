import {Effect, FileSystem} from 'effect';
import {Rpc} from '@aave-effect/chains';
import {AddressInfo, PoolConfig, ReserveData} from 'scripts/configs/types';
import {
  generateJsConstants,
  generateSolidityConstants,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';
import {generateAssetsLibrary} from 'scripts/generator/assetsLibraryGenerator';
import {fetchPoolAddresses} from 'scripts/generator/protocol-v2-generator/fetchPoolAddresses';
import {fetchTokens, inferAdditionalTokenInfo} from 'scripts/generator/protocol-v2-generator/fetchTokens';

export interface PoolV2Addresses {
  POOL_ADDRESSES_PROVIDER: AddressInfo;
  POOL: AddressInfo;
  POOL_IMPL: AddressInfo;
  AAVE_PROTOCOL_DATA_PROVIDER: AddressInfo;
  POOL_CONFIGURATOR: AddressInfo;
  POOL_CONFIGURATOR_IMPL: AddressInfo;
  ORACLE: AddressInfo;
  LENDING_RATE_ORACLE: AddressInfo;
  POOL_ADMIN: AddressInfo;
  EMERGENCY_ADMIN: AddressInfo;
  COLLECTOR: AddressInfo;
  EMISSION_MANAGER: AddressInfo;
  DEFAULT_INCENTIVES_CONTROLLER: AddressInfo;
  LENDING_POOL_COLLATERAL_MANAGER: AddressInfo;
  reservesData: ReserveData[];
}

export const generateProtocolV2Library = Effect.fn('generateProtocolV2Library')(function* (
  poolConfig: PoolConfig,
) {
  const fs = yield* FileSystem.FileSystem;
  const client = yield* (yield* Rpc).client(poolConfig.chainId);
  const poolAddresses = yield* fetchPoolAddresses(client, poolConfig);
  const reservesData = yield* fetchTokens(client, poolAddresses);
  const additionalTokenInfo = yield* inferAdditionalTokenInfo(client, reservesData);

  const name = `AaveV2${poolConfig.name}`;

  yield* fs.writeFileString(
    `./src/${name}.sol`,
    prefixWithGeneratedWarning(
      prefixWithPragma(
        `import {ILendingPoolAddressesProvider, ILendingPool, ILendingPoolConfigurator, IAaveOracle, IAaveProtocolDataProvider, ILendingRateOracle} from './AaveV2.sol';\n` +
          `import {ICollector} from './AaveV3.sol';` +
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
  return {
    pool: poolAddresses.POOL.value,
    name,
    reservesData,
    chainId: poolConfig.chainId,
    js: [`export * as ${name} from './${name}';`],
  };
});
