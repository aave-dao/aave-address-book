import {describe, expect, it} from 'vitest';
import {Effect, FileSystem, Layer} from 'effect';
import {Rpc, type RpcTestHandler} from '@aave-effect/chains';
import {IGovernance_ABI, IPayloadsController_ABI} from '@aave-effect/governance';
import {Hex, decodeFunctionData, encodeFunctionResult, pad, zeroAddress} from 'viem';
import {generateGovernanceLibrary} from 'scripts/generator/governanceV3Generator';
import {getImplementation} from 'scripts/generator/utils';
import {IVotingMachineWithProofs_ABI} from 'src/ts/abis/IVotingMachineWithProofs';
import {IVotingStrategy_ABI} from 'src/ts/abis/IVotingStrategy';

const GOVERNANCE = '0x9AEE0B04504CeF83A65AC3f0e838D0593BCb2BC7';
const PAYLOADS_CONTROLLER = '0xdAbad81aF85554E9ae636395611C58F7eC1aAEc5';
const VOTING_MACHINE = '0x617332a777780F546261247F621051d0b98975Eb';
const POWER_STRATEGY = '0x1111111111111111111111111111111111111111';
const EXECUTOR_LVL_1 = '0x2222222222222222222222222222222222222222';
const EXECUTOR_LVL_2 = '0x3333333333333333333333333333333333333333';
const VOTING_STRATEGY = '0x4444444444444444444444444444444444444444';
const DATA_WAREHOUSE = '0x5555555555555555555555555555555555555555';

const abi = [
  ...IGovernance_ABI,
  ...IPayloadsController_ABI,
  ...IVotingMachineWithProofs_ABI,
  ...IVotingStrategy_ABI,
];

const answer = (functionName: string, args: readonly unknown[] | undefined) => {
  switch (functionName) {
    case 'getPowerStrategy':
      return POWER_STRATEGY;
    case 'getExecutorSettingsByAccessControl':
      return {executor: args?.[0] === 1 ? EXECUTOR_LVL_1 : EXECUTOR_LVL_2, delay: 0};
    case 'VOTING_STRATEGY':
      return VOTING_STRATEGY;
    case 'DATA_WAREHOUSE':
      return DATA_WAREHOUSE;
  }
  throw new Error(`unexpected call ${functionName}`);
};

const mainnet: RpcTestHandler = ({method, params}) => {
  if (method === 'eth_getStorageAt') return pad(EXECUTOR_LVL_1);
  if (method !== 'eth_call') throw new Error(`unexpected method ${method}`);
  const [{data}] = params as [{data: Hex}];
  const {functionName, args} = decodeFunctionData({abi, data});
  return encodeFunctionResult({
    abi,
    functionName,
    result: answer(functionName, args),
  } as Parameters<typeof encodeFunctionResult>[0]);
};

const files = () => {
  const written = new Map<string, string>();
  const layer = FileSystem.layerNoop({
    writeFileString: (path, data) => Effect.sync(() => void written.set(path, data)),
  });
  return {written, layer};
};

describe('generator', () => {
  it('writes a governance library from on-chain reads', async () => {
    const {written, layer} = files();
    const result = await Effect.runPromise(
      generateGovernanceLibrary({
        name: 'Test',
        CHAIN_ID: 1,
        ADDRESSES: {GOVERNANCE, PAYLOADS_CONTROLLER, VOTING_MACHINE},
      }).pipe(Effect.provide(Layer.mergeAll(Rpc.layerTest({1: mainnet}), layer))),
    );

    expect(result.js).toEqual([`export * as GovernanceV3Test from './GovernanceV3Test';`]);
    const solidity = written.get('./src/GovernanceV3Test.sol');
    expect(solidity).toContain(
      `IGovernanceCore internal constant GOVERNANCE = IGovernanceCore(${GOVERNANCE});`,
    );
    expect(solidity).toContain(`address internal constant EXECUTOR_LVL_1 = ${EXECUTOR_LVL_1};`);
    expect(solidity).toContain(`address internal constant EXECUTOR_LVL_2 = ${EXECUTOR_LVL_2};`);
    expect(solidity).toContain(
      `IDataWarehouse internal constant DATA_WAREHOUSE = IDataWarehouse(${DATA_WAREHOUSE});`,
    );
    expect(written.get('./src/ts/GovernanceV3Test.ts')).toContain(
      `export const GOVERNANCE_POWER_STRATEGY = '${POWER_STRATEGY}';`,
    );
  });

  it('fails with RpcConfigError for a chain without a client', async () => {
    const {layer} = files();
    const error = await Effect.runPromise(
      generateGovernanceLibrary({name: 'Test', CHAIN_ID: 10, ADDRESSES: {GOVERNANCE}}).pipe(
        Effect.flip,
        Effect.provide(Layer.mergeAll(Rpc.layerTest({1: mainnet}), layer)),
      ),
    );
    expect(error._tag).toBe('RpcConfigError');
  });

  it('reads the ERC-1967 implementation slot as a checksummed address', async () => {
    const implementation = await Effect.runPromise(
      Rpc.use((rpc) => rpc.client(1)).pipe(
        Effect.flatMap((client) => getImplementation(client, zeroAddress)),
        Effect.provide(Rpc.layerTest({1: mainnet})),
      ),
    );
    expect(implementation).toBe(EXECUTOR_LVL_1);
  });
});
