import {ManagedRuntime} from 'effect';
import {Rpc} from '@aave-effect/chains';
import {RpcLive} from 'scripts/runtime';

const runtime = ManagedRuntime.make(RpcLive);

export const getClient = (chainId: number) =>
  runtime.runSync(Rpc.use((rpc) => rpc.client(chainId)));
