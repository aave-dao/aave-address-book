import {describe, it, expect} from 'vitest';
import {Hex, parseAbi} from 'viem';
import {readContract} from 'viem/actions';
import * as addressBook from 'src/ts/AaveAddressBook';
import {getClient} from 'scripts/clients';

const ABI = parseAbi([
  'function authority() view returns (address)',
  'function getGateway() view returns (address)',
  'function entryPoint() view returns (address)',
]);

const ENTRY_POINT_V07 = '0x0000000071727De22E5E9d8BAf0edAc6f37da032';

// Roots of the Aave App configs that are AccessManaged. The other roots (TRANSFER_HELPER, SWAPPER, the multicalls,
// EARNING_CHAIN_STATE_PROVIDER, PAYMASTER) aren't.
const ACCESS_MANAGED = [
  'POLICY_REGISTRY',
  'ASSET_REGISTRY',
  'PRICE_ORACLE',
  'ALLOCATOR',
  'CCIP_ADAPTER',
  'ADI_ADAPTER',
  'STABLE_VAULT',
  'ACCOUNTING_CHAIN_GATEWAY',
  'CHAIN_BALANCE_ORACLE',
  'EARNING_CHAIN_GATEWAY',
];

const LIBRARIES = {
  AaveAppArbitrum: addressBook.AaveAppArbitrum,
  AaveAppEthereum: addressBook.AaveAppEthereum,
  AaveAppPreProdArbitrum: addressBook.AaveAppPreProdArbitrum,
  AaveAppPreProdEthereum: addressBook.AaveAppPreProdEthereum,
};

// Identity checks only: every root belongs to its deployment. Role holders and permissions are covered by the
// Stable Vault permissions book.
describe('aave app', () => {
  for (const [name, lib] of Object.entries(LIBRARIES)) {
    const addresses = lib as unknown as Record<string, Hex> & {CHAIN_ID: number};
    const client = getClient(addresses.CHAIN_ID);
    const read = (address: Hex, functionName: 'authority' | 'getGateway' | 'entryPoint') =>
      readContract(client, {address, abi: ABI, functionName});

    it(`${name}: roots are managed by ACCESS_MANAGER`, async () => {
      for (const key of ACCESS_MANAGED.filter((k) => addresses[k])) {
        expect(await read(addresses[key], 'authority'), key).toEqual(addresses.ACCESS_MANAGER);
      }
    });

    it(`${name}: bridge adapters point to the gateway`, async () => {
      const gateway = addresses.ACCOUNTING_CHAIN_GATEWAY ?? addresses.EARNING_CHAIN_GATEWAY;
      expect(await read(addresses.CCIP_ADAPTER, 'getGateway')).toEqual(gateway);
      expect(await read(addresses.ADI_ADAPTER, 'getGateway')).toEqual(gateway);
    });

    if (addresses.PAYMASTER) {
      it(`${name}: paymaster uses EntryPoint v0.7`, async () => {
        expect(await read(addresses.PAYMASTER, 'entryPoint')).toEqual(ENTRY_POINT_V07);
      });
    }
  }
});
