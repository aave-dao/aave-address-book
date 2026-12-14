import {Effect} from 'effect';
import {Client, Hex, getAddress} from 'viem';
import {multicall} from 'viem/actions';
import {rpcCall} from '@aave-effect/chains';
import {IHubV4_ABI} from 'src/ts/abis/IHubV4';
import {IERC20Metadata_ABI} from '@aave-effect/evm';

export interface FetchedHubAsset {
  symbol: string;
  underlying: Hex;
  decimals: number;
  assetId: number;
  feeReceiver: Hex;
  irStrategy: Hex;
}

export const fetchHubAssets = Effect.fn('fetchHubAssets')(function* (
  client: Client,
  hubAddress: Hex,
) {
  const hub = getAddress(hubAddress);
  const [assetCount] = yield* rpcCall('getAssetCount', () =>
    multicall(client, {
      allowFailure: false,
      contracts: [{address: hub, abi: IHubV4_ABI, functionName: 'getAssetCount'}],
    }),
  );
  const assetIds = Array.from({length: Number(assetCount)}, (_, assetId) => assetId);

  const assets = yield* rpcCall('getAsset', () =>
    multicall(client, {
      allowFailure: false,
      contracts: assetIds.map(
        (assetId) =>
          ({
            address: hub,
            abi: IHubV4_ABI,
            functionName: 'getAsset',
            args: [BigInt(assetId)],
          }) as const,
      ),
    }),
  );
  const rawSymbols = yield* rpcCall('symbol', () =>
    multicall(client, {
      allowFailure: false,
      contracts: assets.map(
        (asset) =>
          ({
            address: asset.underlying,
            abi: IERC20Metadata_ABI,
            functionName: 'symbol',
          }) as const,
      ),
    }),
  );

  return assets.map(
    (asset, i): FetchedHubAsset => ({
      symbol: rawSymbols[i].replace(/-/g, '_'),
      underlying: asset.underlying,
      decimals: asset.decimals,
      assetId: assetIds[i],
      feeReceiver: asset.feeReceiver,
      irStrategy: asset.irStrategy,
    }),
  );
});
