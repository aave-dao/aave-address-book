import {Effect} from 'effect';
import {Address, Client, getContract} from 'viem';
import {rpcCall} from '@aave-effect/chains';
import {IPool_ABI} from '@aave-effect/aave';
import {bitmapToIndexes} from '@aave-effect/evm';
import {Addresses, EMode, ReserveData} from 'scripts/configs/types';
import {generateSolidityConstants, wrapIntoSolidityLibrary} from 'scripts/generator/utils';
import {fixSymbol} from 'scripts/generator/assetsLibraryGenerator';

/**
 * As eModes are stores in a mapping there is no easy way to fetch "all eModes"
 * Therefore we fetch one after another and simply assume there is no gap > n
 */
export const fetchEModes = Effect.fn('fetchEModes')(function* (
  client: Client,
  poolAddress: Address,
  reserveData: ReserveData[],
) {
  const pool = getContract({address: poolAddress, abi: IPool_ABI, client}).read;

  const eModes = new Map<
    number,
    EMode & {collateralAssets: Address[]; borrowableAssets: Address[]}
  >();
  let i = 1;
  let emptyCount = 0;
  while (true) {
    const id = i;
    const eModeData = yield* rpcCall(`eMode ${id} collateral config`, () =>
      pool.getEModeCategoryCollateralConfig([id]),
    );
    if (eModeData.liquidationThreshold === 0) {
      emptyCount++;
    } else {
      const [collateralBitmap, borrowableBitmap] = yield* Effect.all(
        [
          rpcCall(`eMode ${id} collateral bitmap`, () => pool.getEModeCategoryCollateralBitmap([id])),
          rpcCall(`eMode ${id} borrowable bitmap`, () => pool.getEModeCategoryBorrowableBitmap([id])),
        ],
        {concurrency: 'unbounded'},
      );
      const ltvzeroBitmap = yield* rpcCall(`eMode ${id} ltvzero bitmap`, () =>
        pool.getEModeCategoryLtvzeroBitmap([id]),
      ).pipe(
        Effect.catch(() =>
          Effect.as(
            Effect.log(`Error fetching ltvzeroBitmap for eMode ${id}, pool ${poolAddress}`),
            0n,
          ),
        ),
      );
      const reservesOf = (bitmap: bigint) =>
        bitmapToIndexes(bitmap).map((reserveId) => reserveData.find((r) => r.id === reserveId)!);
      const collaterals = reservesOf(collateralBitmap);
      const borrowables = reservesOf(borrowableBitmap);
      const ltvzeros = reservesOf(ltvzeroBitmap);
      eModes.set(id, {
        label: `${collaterals.map((a) => fixSymbol(a.symbol, a.UNDERLYING))} / ${borrowables.map((a) => fixSymbol(a.symbol, a.UNDERLYING))}`,
        collateralBitmap,
        collateralAssets: collaterals.map((a) => a.UNDERLYING),
        borrowableBitmap,
        borrowableAssets: borrowables.map((a) => a.UNDERLYING),
        ltvzeroBitmap,
        ltvzeroAssets: ltvzeros.map((a) => a.UNDERLYING),
        ...eModeData,
      });
    }
    if (emptyCount > 2) break;
    i++;
  }
  return eModes;
});

export function generateEmodeLibrary(
  chainId: number,
  eModes: Map<number, EMode>,
  libraryName: string,
) {
  const sorted = Array.from(eModes).sort(([keyA], [keyB]) => keyA - keyB);
  const formatted = sorted.reduce((acc, [value, eMode]) => {
    acc[eMode.label] = {
      value,
      type: 'uint8',
    };
    return acc;
  }, {} as Addresses);
  return {
    solidity: wrapIntoSolidityLibrary(
      generateSolidityConstants({
        chainId,
        addresses: {NONE: {value: 0, type: 'uint8'}, ...formatted},
      }),
      libraryName,
    ),
    js: `export const E_MODES = ${JSON.stringify(
      Object.fromEntries(eModes),
      (key, value) => (typeof value === 'bigint' ? value.toString() : value), // return everything else unchanged
      2,
    )} as const;\n`,
  };
}
