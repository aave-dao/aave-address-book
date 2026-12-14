import {Effect} from 'effect';
import {Client, Hex, getAddress} from 'viem';
import {multicall} from 'viem/actions';
import {rpcCall} from '@aave-effect/chains';
import {IHubV4_ABI} from 'src/ts/abis/IHubV4';
import {FetchedHubAsset} from 'scripts/generator/protocol-v4-generator/fetchHubAssets';

export interface FetchedAllSpokes {
  allSpokes: Hex[];
  spokesByAssetId: Map<number, Hex[]>;
}

export const fetchAllSpokes = Effect.fn('fetchAllSpokes')(function* (
  client: Client,
  hubAddress: Hex,
  assets: FetchedHubAsset[],
) {
  const hub = getAddress(hubAddress);

  const counts = yield* rpcCall('getSpokeCount', () =>
    multicall(client, {
      allowFailure: false,
      contracts: assets.map((asset) => ({
        address: hub,
        abi: IHubV4_ABI,
        functionName: 'getSpokeCount',
        args: [BigInt(asset.assetId)],
      })),
    }),
  );

  const tasks = assets.flatMap((asset, i) =>
    Array.from({length: Number(counts[i])}, (_, idx) => ({assetId: asset.assetId, idx})),
  );

  const addresses = yield* rpcCall('getSpokeAddress', () =>
    multicall(client, {
      allowFailure: false,
      contracts: tasks.map((t) => ({
        address: hub,
        abi: IHubV4_ABI,
        functionName: 'getSpokeAddress',
        args: [BigInt(t.assetId), BigInt(t.idx)],
      })),
    }),
  );

  const listedSpokes = addresses.map((address) => getAddress(address));

  // Deactivating a spoke leaves it in the hub's spoke list, so the active flag is
  // what separates a live spoke from a superseded one.
  const configs = yield* rpcCall('getSpokeConfig', () =>
    multicall(client, {
      allowFailure: false,
      contracts: tasks.map((t, i) => ({
        address: hub,
        abi: IHubV4_ABI,
        functionName: 'getSpokeConfig',
        args: [BigInt(t.assetId), listedSpokes[i]],
      })),
    }),
  );

  const allSpokes: Hex[] = [];
  const spokesByAssetId = new Map<number, Hex[]>();
  for (const asset of assets) spokesByAssetId.set(asset.assetId, []);
  tasks.forEach((task, i) => {
    if (!configs[i].active) return;
    allSpokes.push(listedSpokes[i]);
    spokesByAssetId.get(task.assetId)!.push(listedSpokes[i]);
  });

  const result: FetchedAllSpokes = {allSpokes, spokesByAssetId};
  return result;
});
