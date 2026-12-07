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
/**
 * Search nodes per instance for the shortening pass, fixed so the run is deterministic.
 *
 * Round 1 spent 60M nodes a cube and the grader's run timed out: 13 s on this machine is well over
 * the 60 s wall in the competition's pinned image (1 CPU, 512 MB). The practice score plateaus at
 * 667,400 from 8M nodes a cube upward and only reaches 687,565 at 52M, so 12M buys the plateau at a
 * quarter of the work: about 4.5 s here, roughly 20 s in the grader.
 */
const NODES = 12_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  let seed = solve(cube, { maxLength: 22, first: true });
  // The final set is a fresh draw that can be harder: never leave a cube unanswered because the 22-move pass
  // found nothing. The first solution is cheap, so this only costs anything on a cube the first pass missed.
  if (seed.moves === null) seed = solve(cube, { maxLength: 26, first: true });
  const limit = (seed.moves?.length ?? 27) - 1;
  let best = seed.moves;
  if (limit > 0) {
    const deeper = solve(cube, { maxLength: limit, nodes: NODES });
    if (deeper.moves !== null && (best === null || deeper.moves.length < best.length)) best = deeper.moves;
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
