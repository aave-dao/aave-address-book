import {describe, it, expect} from 'vitest';
import {Hex, parseAbi} from 'viem';
import {readContract} from 'viem/actions';
import * as addressBook from 'src/ts/AaveAddressBook';
import {getClient} from 'scripts/clients';

const ABI = parseAbi([
  'function authority() view returns (address)',
  'function getGateway() view returns (address)',
  'function entryPoint() view returns (address)',
  'function moduleId() view returns (string)',
]);

const MODULE_IDS = {
  ADDRESS_BOOK_MODULE: 'aave-labs.address-book-module.1.0.0',
  MULTISIG_VALIDATION_MODULE: 'aave-labs.multi-sig-validation-module.1.0.0',
  ALLOWLIST_MODULE: 'alchemy.allowlist-module.1.0.0',
  SINGLE_SIGNER_VALIDATION_MODULE: 'alchemy.single-signer-validation-module.1.0.0',
};

// Roots of the Stable Vault configs that are AccessManaged. The other roots (TRANSFER_HELPER, SWAPPER, the multicalls,
// EARNING_CHAIN_STATE_PROVIDER and the ERC-4337 contracts) aren't.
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
  StableVaultArbitrum: addressBook.StableVaultArbitrum,
  StableVaultEthereum: addressBook.StableVaultEthereum,
  StableVaultPreProdArbitrum: addressBook.StableVaultPreProdArbitrum,
  StableVaultPreProdEthereum: addressBook.StableVaultPreProdEthereum,
};

// Identity checks only: every root belongs to its deployment. Role holders and permissions are covered by the
// Stable Vault permissions book.
describe('stable vault', () => {
  for (const [name, lib] of Object.entries(LIBRARIES)) {
    const addresses = lib as unknown as Record<string, Hex> & {CHAIN_ID: number};
    const client = getClient(addresses.CHAIN_ID);
    const read = (
      address: Hex,
      functionName: 'authority' | 'getGateway' | 'entryPoint' | 'moduleId',
    ) => readContract(client, {address, abi: ABI, functionName});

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
      it(`${name}: paymaster uses the account factory's EntryPoint`, async () => {
        expect(await read(addresses.PAYMASTER, 'entryPoint')).toEqual(addresses.ENTRY_POINT);
      });

      it(`${name}: account modules have the expected module ids`, async () => {
        for (const [key, id] of Object.entries(MODULE_IDS)) {
          expect(await read(addresses[key], 'moduleId'), key).toEqual(id);
        }
      });
    }
  }
});
