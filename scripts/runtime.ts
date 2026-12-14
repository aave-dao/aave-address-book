import {Config, Effect, Layer, Option} from 'effect';
import {FetchHttpClient} from 'effect/http';
import {NodeFileSystem} from '@effect/platform-node';
import {Rpc} from '@aave-effect/chains';
import {Explorers} from '@aave-effect/explorers';

const optionalEnv = (name: string) =>
  Config.option(Config.String(name)).pipe(Effect.map(Option.getOrUndefined));

export const RpcLive = Layer.unwrap(
  Effect.gen(function* () {
    return Rpc.layerWith({
      alchemyKey: yield* optionalEnv('ALCHEMY_API_KEY'),
      quicknodeEndpointName: yield* optionalEnv('QUICKNODE_ENDPOINT_NAME'),
      quicknodeToken: yield* optionalEnv('QUICKNODE_TOKEN'),
      // backoff absorbs provider CU/s throttling when sanity tests fire concurrently
      transport: {timeout: 30_000, retryCount: 5},
      clientConfig: {batch: {multicall: true}},
    });
  }),
).pipe(Layer.provide(FetchHttpClient.layer));

export const ExplorersLive = Explorers.layer.pipe(Layer.provide(FetchHttpClient.layer));

export const GeneratorLive = Layer.mergeAll(RpcLive, NodeFileSystem.layer);
