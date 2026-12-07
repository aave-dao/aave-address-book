import * as fs from 'fs';
import {Addresses, NetworkAddresses} from 'scripts/configs/types';
import {
  extractTypes,
  generateJsConstants,
  generateSolidityConstants,
  prefixWithGeneratedWarning,
  prefixWithPragma,
  wrapIntoSolidityLibrary,
} from 'scripts/generator/utils';

export function generateNetworkAddresses(
  config: NetworkAddresses<any>,
  v3Addresses: Addresses = {},
) {
  const name = `Misc${config.name}`;

  for (const key of Object.keys(v3Addresses)) {
    if (key in config.addresses)
      throw new Error(`${name}: ${key} is fetched from the V3 pool, remove it from the config`);
  }
  const addresses = {...v3Addresses, ...config.addresses};

  let solidityLibrary = wrapIntoSolidityLibrary(
    generateSolidityConstants({chainId: config.chainId, addresses}),
    name,
  );

  const types = extractTypes(addresses);
  if (types.includes('IAaveEcosystemReserveController')) types.push('IStreamable');
  if (types.length) solidityLibrary = `import {${types.join(', ')}} from './Misc.sol';\n` + solidityLibrary;

  fs.writeFileSync(
    `./src/${name}.sol`,
    prefixWithGeneratedWarning(prefixWithPragma(solidityLibrary)),
  );
  fs.writeFileSync(
    `./src/ts/${name}.ts`,
    prefixWithGeneratedWarning(
      generateJsConstants({
        chainId: config.chainId,
        addresses: {...addresses, CHAIN_ID: {value: config.chainId, type: 'uint256'}},
      }).join('\n'),
    ),
  );
  return {
    js: [`export * as ${name} from './${name}';`],
  };
}
