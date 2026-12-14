import {Effect, FileSystem} from 'effect';
import {NodeFileSystem, NodeRuntime} from '@effect/platform-node';
import {flattenedAddresses} from 'ui/src/utils/getAddresses';
import {chainById} from 'scripts/generator/utils';

const addresses = flattenedAddresses.filter((item) => !chainById(item.chainId).testnet);

const safe = `address,name,chainId\n${addresses
  .sort((a, b) => a.chainId! - b.chainId!)
  .map((address) => `${address.value},${address.path.join(' ')},${address.chainId}`)
  .join('\n')}`;

FileSystem.FileSystem.pipe(
  Effect.flatMap((fs) => fs.writeFileString('./safe.csv', safe)),
  Effect.provide(NodeFileSystem.layer),
  NodeRuntime.runMain,
);
