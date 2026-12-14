import {Effect, FileSystem} from 'effect';
import {Address, Client, Hex, getContract} from 'viem';
import {Rpc, rpcCall} from '@aave-effect/chains';
import {IGovernance_ABI, IPayloadsController_ABI} from '@aave-effect/governance';
import {Addresses, GovernanceConfig} from 'scripts/configs/types';
import {
  extractTypes,
  generateJsConstants,
  generateSolidityConstants,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';
import {IVotingStrategy_ABI} from 'src/ts/abis/IVotingStrategy';
import {IVotingMachineWithProofs_ABI} from 'src/ts/abis/IVotingMachineWithProofs';

type ExecutorsV3 = {
  EXECUTOR_LVL_1: Hex;
  EXECUTOR_LVL_2?: Hex;
};

export const fetchV3ExecutorAddresses = (client: Client, payloadsController: Hex) => {
  const contract = getContract({address: payloadsController, abi: IPayloadsController_ABI, client});
  const executor = (accessLevel: number) =>
    rpcCall(`executor ${accessLevel} of ${payloadsController}`, () =>
      contract.read.getExecutorSettingsByAccessControl([accessLevel]),
    ).pipe(Effect.map((settings) => settings.executor));
  return Effect.all([executor(1), executor(2)], {concurrency: 'unbounded'}).pipe(
    Effect.map(([lvl1, lvl2]): ExecutorsV3 => ({EXECUTOR_LVL_1: lvl1, EXECUTOR_LVL_2: lvl2})),
  );
};

const getVotingStrategyAndWarehouse = Effect.fn('getVotingStrategyAndWarehouse')(function* (
  votingMachine: Address,
  client: Client,
) {
  const votingStrategy = yield* rpcCall(`VOTING_STRATEGY of ${votingMachine}`, () =>
    getContract({
      address: votingMachine,
      abi: IVotingMachineWithProofs_ABI,
      client,
    }).read.VOTING_STRATEGY(),
  );
  const warehouse = yield* rpcCall(`DATA_WAREHOUSE of ${votingStrategy}`, () =>
    getContract({address: votingStrategy, abi: IVotingStrategy_ABI, client}).read.DATA_WAREHOUSE(),
  );
  return {
    VOTING_STRATEGY: {value: votingStrategy, type: 'IVotingStrategy'},
    DATA_WAREHOUSE: {value: warehouse, type: 'IDataWarehouse'},
  };
});

const getGovernanceV3Addresses = Effect.fn('getGovernanceV3Addresses')(function* ({
  CHAIN_ID,
  ADDRESSES,
}: GovernanceConfig) {
  const client = yield* (yield* Rpc).client(CHAIN_ID);
  let addresses: Addresses = {...ADDRESSES};
  if (ADDRESSES.GOVERNANCE) {
    const governance = ADDRESSES.GOVERNANCE;
    addresses.GOVERNANCE_POWER_STRATEGY = yield* rpcCall(`power strategy of ${governance}`, () =>
      getContract({address: governance, abi: IGovernance_ABI, client}).read.getPowerStrategy(),
    );
    addresses.GOVERNANCE = {value: governance, type: 'IGovernanceCore'};
  }

  if (ADDRESSES.PAYLOADS_CONTROLLER) {
    const executors = yield* fetchV3ExecutorAddresses(client, ADDRESSES.PAYLOADS_CONTROLLER);
    addresses.PAYLOADS_CONTROLLER = {
      value: ADDRESSES.PAYLOADS_CONTROLLER,
      type: 'IPayloadsControllerCore',
    };
    addresses = {...addresses, ...executors};
  }
  if (ADDRESSES.PERMISSIONED_PAYLOADS_CONTROLLER) {
    const executors = yield* fetchV3ExecutorAddresses(
      client,
      ADDRESSES.PERMISSIONED_PAYLOADS_CONTROLLER,
    );
    addresses.PERMISSIONED_PAYLOADS_CONTROLLER = {
      value: ADDRESSES.PERMISSIONED_PAYLOADS_CONTROLLER,
      type: 'IPayloadsControllerCore',
    };
    addresses = {
      ...addresses,
      PERMISSIONED_PAYLOADS_CONTROLLER_EXECUTOR: executors.EXECUTOR_LVL_1,
    };
  }
  if (ADDRESSES.VOTING_MACHINE) {
    const strategyAndWareHouse = yield* getVotingStrategyAndWarehouse(
      ADDRESSES.VOTING_MACHINE,
      client,
    );
    addresses = {...addresses, ...strategyAndWareHouse};
  }
  return addresses;
});

export const generateGovernanceLibrary = Effect.fn('generateGovernanceLibrary')(function* (
  config: GovernanceConfig,
) {
  const fs = yield* FileSystem.FileSystem;
  const addresses = yield* getGovernanceV3Addresses(config);
  const name = `GovernanceV3${config.name}`;

  yield* fs.writeFileString(
    `./src/${name}.sol`,
    prefixWithPragma(
      prefixWithGeneratedWarning(
        `import {${extractTypes(addresses).join(', ')}} from './GovernanceV3.sol';\n\n` +
          wrapIntoSolidityLibrary(
            generateSolidityConstants({chainId: config.CHAIN_ID, addresses}),
            name,
          ),
      ),
    ),
  );
  yield* fs.writeFileString(
    `./src/ts/${name}.ts`,
    generateJsConstants({
      chainId: config.CHAIN_ID,
      addresses: {...addresses, CHAIN_ID: {value: config.CHAIN_ID, type: 'uint256'}},
    }).join('\n'),
  );
  return {
    js: [`export * as ${name} from './${name}';`],
  };
});
