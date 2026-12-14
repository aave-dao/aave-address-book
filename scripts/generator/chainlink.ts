import {Effect, FileSystem} from 'effect';
import {ChainId, chainlinkFeeds} from '@aave-effect/chains';
import {Hex} from 'viem';
import {GeneratorError} from 'scripts/errors';
import {
  generateJsConstants,
  generateSolidityConstants,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';

const CHAIN_ID_TO_NAME: Record<number, string> = {
  [ChainId.mainnet]: 'Ethereum',
  [ChainId.polygon]: 'Polygon',
  [ChainId.avalanche]: 'Avalanche',
  [ChainId.arbitrum]: 'Arbitrum',
  [ChainId.optimism]: 'Optimism',
  [ChainId.gnosis]: 'Gnosis',
  [ChainId.base]: 'Base',
  [ChainId.metis]: 'Metis',
  [ChainId.bnb]: 'BNB',
  [ChainId.celo]: 'Celo',
  [ChainId.linea]: 'Linea',
  [ChainId.scroll]: 'Scroll',
  [ChainId.zksync]: 'ZkSync',
  [ChainId.sonic]: 'Sonic',
  [ChainId.mantle]: 'Mantle',
  [ChainId.soneium]: 'Soneium',
  [ChainId.arc]: 'Arc',
};

export const generateChainlink = Effect.fn('generateChainlink')(function* () {
  const fs = yield* FileSystem.FileSystem;
  const js: string[] = [];
  for (const [chainId, feeds] of Object.entries(chainlinkFeeds)) {
    const chainName = CHAIN_ID_TO_NAME[Number(chainId)];
    if (!chainName) {
      return yield* Effect.fail(
        new GeneratorError({message: `Skipped chainId: ${chainId} on chainlink`}),
      );
    }
    const name = `Chainlink${chainName}`;
    const addresses: Record<string, Hex> = {};
    for (const feed of feeds) {
      // the name is not unique as there are multiple feeds e.g. for USDC / USDC
      // therefore we prefix svr feeds with `SVR_` and suffix the underlying base feed with `_BASE`
      if ('secondaryProxyAddress' in feed && feed.secondaryProxyAddress) {
        addresses[feed.name] = feed.secondaryProxyAddress;
        addresses[feed.name + '_BASE'] = feed.proxyAddress;
      } else if (feed.proxyAddress) addresses[feed.name] = feed.proxyAddress;
    }

    const solidityLibrary = wrapIntoSolidityLibrary(
      generateSolidityConstants({
        chainId: Number(chainId),
        addresses,
      }),
      name,
    );

    yield* fs.writeFileString(
      `./src/${name}.sol`,
      prefixWithGeneratedWarning(prefixWithPragma(solidityLibrary)),
    );
    yield* fs.writeFileString(
      `./src/ts/${name}.ts`,
      prefixWithGeneratedWarning(
        generateJsConstants({
          chainId: Number(chainId),
          addresses: {...addresses, CHAIN_ID: {value: Number(chainId), type: 'uint256'}},
        }).join('\n'),
      ),
    );
    js.push(`export * as ${name} from './${name}';`);
  }
  return {js};
});
