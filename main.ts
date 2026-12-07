// rubiks-cube-solver-01 entry: two-phase with a bounded deeper search.
//
// For each instance: a first answer at most 22 moves (the house baseline's own behaviour), then a
// second search with a fixed node budget that keeps looking for anything shorter, and the shorter
// of the two is written. The budget is a node count, never the clock, so two runs write the same
// bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Search nodes per instance for the shortening pass, fixed so the run is deterministic. */
const NODES = 60_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  const seed = solve(cube, { maxLength: 22, first: true });
  const limit = (seed.moves?.length ?? 23) - 1;
  let best = seed.moves;
  if (limit > 0) {
    const deeper = solve(cube, { maxLength: limit, nodes: NODES });
    if (deeper.moves !== null && (best === null || deeper.moves.length < best.length)) best = deeper.moves;
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
