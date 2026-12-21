import {ChainId} from '@aave-dao/toolbox';
import {describe, expect, it} from 'vitest';
import {flattenedAddresses} from 'ui/src/utils/getAddresses';
import {getAddress, getContract, Hex, PublicClient} from 'viem';
import {getCode} from 'viem/actions';
import {getClient} from 'scripts/clients';

// https://docs.tempo.xyz/protocol/tip20/spec
const TIP20_FACTORY = getAddress('0x20fc000000000000000000000000000000000000');
const TIP20_PREFIX = '0x20c000000000000000000000';

const ITIP20Factory_ABI = [
  {
    type: 'function',
    name: 'isTIP20',
    stateMutability: 'view',
    inputs: [{name: 'token', type: 'address'}],
    outputs: [{name: '', type: 'bool'}],
  },
] as const;

describe('tip-20 tokens', {timeout: 120_000}, () => {
  it('should be registered on the TIP-20 factory', async () => {
    const client = getClient(ChainId.tempo) as PublicClient;
    const factory = getContract({abi: ITIP20Factory_ABI, address: TIP20_FACTORY, client});

    const candidates = [
      ...new Set(
        flattenedAddresses
          .filter(
            (item) =>
              item.chainId === ChainId.tempo && item.value.toLowerCase().startsWith(TIP20_PREFIX),
          )
          .map((item) => item.value),
      ),
    ];

    const notRegistered: string[] = [];
    let tip20Count = 0;
    for (const value of candidates) {
      const code = await getCode(client, {address: value as Hex});
      // real bytecode means an ordinary contract; empty code must still fail the factory check
      if (code && code !== '0xef') continue;
      tip20Count++;
      if (!(await factory.read.isTIP20([value as Hex]))) notRegistered.push(value);
    }

    // fails if detection silently matches nothing
    expect(tip20Count).toBeGreaterThan(0);
    expect(notRegistered).toEqual([]);
  });
});
