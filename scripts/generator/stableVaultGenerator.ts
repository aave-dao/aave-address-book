import {Effect, FileSystem} from 'effect';
import {Client, Hex, getAddress, getContract, parseAbi, zeroAddress} from 'viem';
import {Rpc, rpcCall} from '@aave-effect/chains';
import {
  StableVaultAccountingConfig,
  StableVaultChainKind,
  StableVaultConfig,
  StableVaultEarningConfig,
  Addresses,
} from 'scripts/configs/types';
import {fixSymbol} from 'scripts/generator/assetsLibraryGenerator';
import {
  generateJsConstants,
  generateSolidityConstants,
  getImplementation,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';

const INTERFACES: Record<string, {type: string; file: string}> = {
  ACCESS_MANAGER: {type: 'IAccessManager', file: 'IAccessManager.sol'},
  ACCOUNTING_CHAIN_GATEWAY: {type: 'IAccountingChainGateway', file: 'IAccountingChainGateway.sol'},
  ALLOCATOR: {type: 'IAllocator', file: 'IAllocator.sol'},
  ASSET_REGISTRY: {type: 'IAssetRegistry', file: 'IAssetRegistry.sol'},
  CCIP_ADAPTER: {type: 'ICcipAdapter', file: 'ICcipAdapter.sol'},
  CHAIN_BALANCE_ORACLE: {type: 'IChainBalanceOracle', file: 'IChainBalanceOracle.sol'},
  DEPOSIT_POLICY: {type: 'IDepositPolicy', file: 'IStableVaultPolicies.sol'},
  EARNING_CHAIN_GATEWAY: {type: 'IEarningChainGateway', file: 'IEarningChainGateway.sol'},
  EARNING_CHAIN_STATE_PROVIDER: {
    type: 'IEarningChainStateProvider',
    file: 'IEarningChainStateProvider.sol',
  },
  FUNDS_BRIDGING_POLICY: {type: 'IFundsBridgingPolicy', file: 'IStableVaultPolicies.sol'},
  FUNDS_HANDLER: {type: 'IFundsHandler', file: 'IFundsHandler.sol'},
  IOU_TOKEN: {type: 'IIouToken', file: 'IIouToken.sol'},
  IOU_TOKEN_MANAGER: {type: 'IIouTokenManager', file: 'IIouTokenManager.sol'},
  SLIPPAGE_COVERAGE_VAULT: {type: 'ISlippageCoverageVault', file: 'ISlippageCoverageVault.sol'},
  STABLE_VAULT: {type: 'IStableVault', file: 'IStableVault.sol'},
  WITHDRAWAL_EXECUTION_POLICY: {
    type: 'IWithdrawalExecutionPolicy',
    file: 'IStableVaultPolicies.sol',
  },
};

const CHAIN_BALANCE_ORACLE_ADAPTER = {
  type: 'IChainBalanceOracleAdapter',
  file: 'IChainBalanceOracleAdapter.sol',
};
const interfaceOf = (key: string) =>
  INTERFACES[key] ??
  (key.startsWith('CHAIN_BALANCE_ORACLE_ADAPTER_') ? CHAIN_BALANCE_ORACLE_ADAPTER : undefined);

const POLICY_IDS: Record<StableVaultChainKind, Record<string, Hex>> = {
  [StableVaultChainKind.Accounting]: {
    // StableVault.DEPOSIT_POLICY_ID
    DEPOSIT_POLICY: '0x780c69a8d1890ef009c0e82622a8ad8b5fcebdb4655a550589c95587ab9f8737',
    // StableVault.WITHDRAWAL_REQUEST_POLICY_ID
    WITHDRAWAL_REQUEST_POLICY: '0x9c238a3c8b0489eb6352e8961b4f7a11406d8d4dea0b75e9f2b5cab473d164d8',
    // StableVault.WITHDRAWAL_EXECUTION_POLICY_ID
    WITHDRAWAL_EXECUTION_POLICY:
      '0x0b31c7380981f7a065b16980994765a46c7c2446175bc97b41109919817f1ca2',
    // FundsHandler.BRIDGE_POLICY_ID
    FUNDS_BRIDGING_POLICY: '0xe8134dfa9ba78c8f4bc7215c2603da92d80f826e18cf8cf1673b973cae3e6165',
    // Allocator.REBALANCE_POLICY_ID
    REBALANCE_POLICY: '0xc8677baa58e60e0903b82d16b92a11a49685a8844fe0f67b4f06e7d3ecef34cb',
  },
  [StableVaultChainKind.Earning]: {
    // EarningChainGateway.WITHDRAWAL_EXECUTION_POLICY_ID
    WITHDRAWAL_EXECUTION_POLICY:
      '0xf213893b1e253163c05de458d1c9283d3155b096d439aab98ea90b491dce4bfb',
    // EarningChainGateway.BRIDGE_POLICY_ID
    FUNDS_BRIDGING_POLICY: '0x537fb58e71f5b54dc09d8afff5cbf9bf5e630233f65f0531590f8cfa4a81bc6c',
    // Allocator.REBALANCE_POLICY_ID
    REBALANCE_POLICY: '0xc8677baa58e60e0903b82d16b92a11a49685a8844fe0f67b4f06e7d3ecef34cb',
  },
};

const ABI = parseAbi([
  'function getPolicy(bytes32 policyId) view returns (address)',
  'function getIouTokenManager() view returns (address)',
  'function getFundsHandler() view returns (address)',
  'function getAsset() view returns (address)',
  'function getSlippageVault() view returns (address)',
  'function getCrossChainController() view returns (address)',
  'function getChainBalanceOracleAdapter(uint256 chainId) view returns (address)',
  'function getRegisteredAssets() view returns (address[])',
  'function getStrategiesForAsset(address asset) view returns (address[])',
  'function getOracleAdapterForAsset(address asset) view returns (address)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function ENTRY_POINT() view returns (address)',
  'function ACCOUNT_IMPL() view returns (address)',
  'function SINGLE_SIGNER_VALIDATION_MODULE() view returns (address)',
]);

type StableVaultAsset = {
  decimals: number;
  UNDERLYING: Hex;
  PRICE_ORACLE_ADAPTER: Hex;
  STRATEGIES: Hex[];
};

const at = (client: Client, address: Hex) => getContract({address, abi: ABI, client}).read;

const fetchWiring = Effect.fn('fetchWiring')(function* (
  client: Client,
  kind: StableVaultChainKind,
  config: StableVaultConfig,
  gateway: Hex,
) {
  const a = config.addresses;
  const wiring: Record<string, Hex> = {};
  for (const [key, id] of Object.entries(POLICY_IDS[kind])) {
    wiring[key] = yield* rpcCall(`getPolicy ${key}`, () =>
      at(client, a.POLICY_REGISTRY).getPolicy([id]),
    );
  }
  const iouTokenManager = yield* rpcCall('getIouTokenManager', () =>
    at(client, gateway).getIouTokenManager(),
  );
  wiring.IOU_TOKEN_MANAGER = iouTokenManager;
  wiring.IOU_TOKEN = yield* rpcCall('getAsset', () => at(client, iouTokenManager).getAsset());
  wiring.SLIPPAGE_COVERAGE_VAULT = yield* rpcCall('getSlippageVault', () =>
    at(client, a.SWAPPER).getSlippageVault(),
  );
  wiring.ADI_CROSS_CHAIN_CONTROLLER = yield* rpcCall('getCrossChainController', () =>
    at(client, a.ADI_ADAPTER).getCrossChainController(),
  );
  return wiring;
});

const fetchAccountingWiring = Effect.fn('fetchAccountingWiring')(function* (
  client: Client,
  config: StableVaultAccountingConfig,
) {
  const a = config.addresses;
  const factory = at(client, a.ACCOUNT_FACTORY);
  const wiring: Record<string, Hex> = {};
  wiring.FUNDS_HANDLER = yield* rpcCall('getFundsHandler', () =>
    at(client, a.ACCOUNTING_CHAIN_GATEWAY).getFundsHandler(),
  );
  wiring.ENTRY_POINT = yield* rpcCall('ENTRY_POINT', () => factory.ENTRY_POINT());
  wiring.ACCOUNT_IMPL = yield* rpcCall('ACCOUNT_IMPL', () => factory.ACCOUNT_IMPL());
  wiring.SINGLE_SIGNER_VALIDATION_MODULE = yield* rpcCall('SINGLE_SIGNER_VALIDATION_MODULE', () =>
    factory.SINGLE_SIGNER_VALIDATION_MODULE(),
  );
  for (const [name, chainId] of Object.entries(config.earningChains)) {
    wiring[`CHAIN_BALANCE_ORACLE_ADAPTER_${name}`] = yield* rpcCall(
      `getChainBalanceOracleAdapter ${name}`,
      () => at(client, a.CHAIN_BALANCE_ORACLE).getChainBalanceOracleAdapter([BigInt(chainId)]),
    );
  }
  return wiring;
});

const fetchAssets = Effect.fn('fetchAssets')(function* (client: Client, config: StableVaultConfig) {
  const a = config.addresses;
  const underlyings = yield* rpcCall('getRegisteredAssets', () =>
    at(client, a.ASSET_REGISTRY).getRegisteredAssets(),
  );
  const assets: Record<string, StableVaultAsset> = {};
  for (const underlying of underlyings) {
    const token = at(client, underlying);
    const [symbol, decimals, oracleAdapter, strategies] = yield* Effect.all(
      [
        rpcCall(`symbol of ${underlying}`, () => token.symbol()),
        rpcCall(`decimals of ${underlying}`, () => token.decimals()),
        rpcCall(`getOracleAdapterForAsset ${underlying}`, () =>
          at(client, a.PRICE_ORACLE).getOracleAdapterForAsset([underlying]),
        ),
        rpcCall(`getStrategiesForAsset ${underlying}`, () =>
          at(client, a.ALLOCATOR).getStrategiesForAsset([underlying]),
        ),
      ],
      {concurrency: 'unbounded'},
    );

    assets[fixSymbol(symbol, underlying)] = {
      decimals: Number(decimals),
      UNDERLYING: getAddress(underlying),
      PRICE_ORACLE_ADAPTER: getAddress(oracleAdapter),
      STRATEGIES: strategies.map((strategy) => getAddress(strategy)),
    };
  }
  return assets;
});

const withImplementations = Effect.fn('withImplementations')(function* (
  client: Client,
  addresses: Record<string, Hex>,
) {
  const out: Record<string, Hex> = {};
  for (const [key, value] of Object.entries(addresses)) {
    out[key] = value;
    if (key === 'MAIN_ADMIN' || key === 'SECONDARY_ADMIN' || value === zeroAddress) continue;
    const impl = yield* getImplementation(client, value);
    if (impl !== zeroAddress) out[`${key}_IMPL`] = impl;
  }
  return out;
});

export function generateStableVaultAccountingChain(config: StableVaultAccountingConfig) {
  return generateStableVault(
    StableVaultChainKind.Accounting,
    config,
    config.addresses.ACCOUNTING_CHAIN_GATEWAY,
    (client) => fetchAccountingWiring(client, config),
  );
}

export function generateStableVaultEarningChain(config: StableVaultEarningConfig) {
  return generateStableVault(
    StableVaultChainKind.Earning,
    config,
    config.addresses.EARNING_CHAIN_GATEWAY,
    () => Effect.succeed({}),
  );
}

const generateStableVault = Effect.fn('generateStableVault')(function* <E>(
  chainKind: StableVaultChainKind,
  config: StableVaultConfig,
  gateway: Hex,
  fetchChainKindWiring: (client: Client) => Effect.Effect<Record<string, Hex>, E>,
) {
  const fs = yield* FileSystem.FileSystem;
  const client = yield* (yield* Rpc).client(config.chainId);

  const name = `StableVault${config.name}`;
  const kind = StableVaultChainKind[chainKind];
  const {MAIN_ADMIN, SECONDARY_ADMIN, ...roots} = config.addresses;
  const all = yield* withImplementations(client, {
    ...roots,
    ...(yield* fetchWiring(client, chainKind, config, gateway)),
    ...(yield* fetchChainKindWiring(client)),
    MAIN_ADMIN,
    SECONDARY_ADMIN,
  });
  const assets = yield* fetchAssets(client, config);

  const addresses: Addresses = Object.fromEntries(
    Object.entries(all).map(([key, value]) => [
      key,
      interfaceOf(key) ? {value, type: interfaceOf(key)!.type} : value,
    ]),
  );
  const interfaceImports = Object.entries(
    Object.keys(all)
      .filter((k) => interfaceOf(k) && all[k] !== zeroAddress)
      .reduce<Record<string, Set<string>>>((acc, k) => {
        (acc[interfaceOf(k)!.file] ??= new Set()).add(interfaceOf(k)!.type);
        return acc;
      }, {}),
  )
    .map(([file, types]) => `import {${[...types].join(', ')}} from './common/${file}';\n`)
    .join('');

  const assetConstants: Record<string, Addresses[keyof Addresses]> = {};
  for (const [symbol, asset] of Object.entries(assets)) {
    assetConstants[`${symbol}_UNDERLYING`] = asset.UNDERLYING;
    assetConstants[`${symbol}_DECIMALS`] = {value: asset.decimals, type: 'uint8'};
    assetConstants[`${symbol}_PRICE_ORACLE_ADAPTER`] = asset.PRICE_ORACLE_ADAPTER;
  }

  yield* fs.writeFileString(
    `./src/${name}.sol`,
    prefixWithGeneratedWarning(
      prefixWithPragma(
        `import {StableVaultChainKind} from './common/StableVaultTypes.sol';\n` +
          interfaceImports +
          '\n' +
          wrapIntoSolidityLibrary(
            [
              `StableVaultChainKind internal constant CHAIN_KIND = StableVaultChainKind.${kind};\n`,
              ...generateSolidityConstants({chainId: config.chainId, addresses}),
            ],
            name,
          ) +
          '\n' +
          wrapIntoSolidityLibrary(
            generateSolidityConstants({
              chainId: config.chainId,
              addresses: assetConstants as Addresses,
            }),
            `${name}Assets`,
          ),
      ),
    ),
  );
  yield* fs.writeFileString(
    `./src/ts/${name}.ts`,
    prefixWithGeneratedWarning(
      `export const CHAIN_KIND = '${kind}' as const;\n\n` +
        generateJsConstants({
          chainId: config.chainId,
          addresses: {...all, CHAIN_ID: {value: config.chainId, type: 'uint256'}},
        }).join('\n') +
        `\nexport const ASSETS = ${JSON.stringify(assets, null, 2)} as const;\n`,
    ),
  );

  return {
    js: [`export * as ${name} from './${name}';`],
  };
});
