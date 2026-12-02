import * as fs from 'fs';
import {NetworkAddresses} from 'scripts/configs/types';
import {
  generateJsConstants,
  generateSolidityConstants,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';

export function generateNetworkAddresses(config: NetworkAddresses<any>) {
  const name = `Misc${config.name}`;

  let solidityLibrary = wrapIntoSolidityLibrary(
    generateSolidityConstants({chainId: config.chainId, addresses: config.addresses}),
    name,
  );

  if (/IAaveEcosystemReserveController/g.test(solidityLibrary))
    solidityLibrary =
      `import {IAaveEcosystemReserveController} from './common/IAaveEcosystemReserveController.sol';\n` +
      `import {IStreamable} from './common/IStreamable.sol';\n` +
      solidityLibrary;

  if (/ICollector/g.test(solidityLibrary))
    solidityLibrary = `import {ICollector} from './AaveV3.sol';\n` + solidityLibrary;

  fs.writeFileSync(
    `./src/${name}.sol`,
    prefixWithGeneratedWarning(prefixWithPragma(solidityLibrary)),
  );
  fs.writeFileSync(
    `./src/ts/${name}.ts`,
    prefixWithGeneratedWarning(
      generateJsConstants({
        chainId: config.chainId,
        addresses: {...config.addresses, CHAIN_ID: {value: config.chainId, type: 'uint256'}},
      }).join('\n'),
    ),
  );
  return {
    js: [`export * as ${name} from './${name}';`],
  };
}
