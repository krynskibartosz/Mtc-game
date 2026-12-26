import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateBonusAt,
  applyBreezeTool,
  applyShovelTool,
  bonusForGroupSize,
  createBoardFromLevel,
  findMatchGroups,
  grantExtraMoves,
  isValidShovelTarget,
  performSwap,
  RAINBOW_CAPACITY,
} from './board';
import { LevelDefinition } from './types';

function makeBaseLevel(overrides: Partial<LevelDefinition> = {}): LevelDefinition {
  return {
    id: 99,
    title: 'Test',
    subtitle: 'Test',
    zoneId: 'jardin_retrouve',
    rows: 8,
    cols: 8,
    colors: ['leaf', 'berry', 'drop', 'flower'],
    moves: 10,
    seed: 42,
    goals: [{ id: 'g1', type: 'collect', color: 'leaf', target: 10, label: 'Feuilles' }],
    blockers: [],
    exitCols: [],
    rewardStars: 1,
    rewardCoins: 50,
    ...overrides,
  };
}

test('non-adjacent swap is rejected without losing a move', () => {
  const board = createBoardFromLevel(makeBaseLevel());
  const res = performSwap(board, { row: 0, col: 0 }, { row: 2, col: 2 });
  assert.equal(res.valid, false);
  assert.equal(res.consumedMove, false);
  assert.equal(res.state.movesLeft, 10);
});

test('adjacent swap without match is rejected without losing a move', () => {
  const layout = [
    'LBDFLBDF',
    'DFLBDFLB',
    'LBDFLBDF',
    'DFLBDFLB',
    'LBDFLBDF',
    'DFLBDFLB',
    'LBDFLBDF',
    'DFLBDFLB',
  ];
  const board = createBoardFromLevel(makeBaseLevel({ initialLayout: layout }));
  assert.equal(findMatchGroups(board).length, 0);
  const res = performSwap(board, { row: 0, col: 0 }, { row: 0, col: 1 });
  assert.equal(res.valid, false);
  assert.equal(res.consumedMove, false);
  assert.equal(res.state.movesLeft, 10);
});

test('intersecting T/L groups deduplicate shared cell and create Bourrasque (5 pieces)', () => {
  // Swapping (2,2)='B' with (2,3)='L' forms a 5-cell T-shape of 'L' at (2,2):
  // Horizontal: (2,0), (2,1), (2,2); Vertical: (0,2), (1,2), (2,2) -> 5 unique cells!
  const layout = [
    'DBLBDFBF',
    'FDLFBDFD',
    'LLBLDFBL',
    'BFDFBFLD',
    'DFBLDFBF',
    'FDBFLDBD',
    'BDFDFBFL',
    'LBFDLDFB',
  ];
  const board = createBoardFromLevel(makeBaseLevel({ initialLayout: layout }));
  const res = performSwap(board, { row: 2, col: 3 }, { row: 2, col: 2 });
  assert.equal(res.valid, true);
  assert.equal(res.consumedMove, true);
  assert.equal(res.waves[0].cleared.filter((c) => c.color === 'leaf').length, 5);
  assert.equal(res.waves[0].createdBonuses.length, 1);
  assert.equal(res.waves[0].createdBonuses[0].bonus, 'bourrasque');
  assert.equal(res.waves[0].createdBonuses[0].row, 2);
  assert.equal(res.waves[0].createdBonuses[0].col, 2);
  // Goal must count exactly 5 leaves from wave 0 (no double-counting at intersection)
  assert.ok(res.state.goals[0].current >= 5);
});

test('bonus creation thresholds 4 / 5 / 6 / 7+', () => {
  assert.equal(bonusForGroupSize(3), null);
  assert.equal(bonusForGroupSize(4), 'eclat');
  assert.equal(bonusForGroupSize(5), 'bourrasque');
  assert.equal(bonusForGroupSize(6), 'tourbillon');
  assert.equal(bonusForGroupSize(7), 'tempete');
  assert.equal(bonusForGroupSize(9), 'tempete');
});

test('rainbow sphere charges via bonus activations and clears a color on swap', () => {
  const board = createBoardFromLevel(
    makeBaseLevel({
      blockers: [{ row: 4, col: 4, kind: 'bonus_bourrasque' }],
    }),
  );
  // Pre-charge to 9 so activating Bourrasque (+2) crosses 10 and retains 1 overflow
  board.rainbowCharge = RAINBOW_CAPACITY - 1;
  const res = activateBonusAt(board, { row: 4, col: 4 });
  assert.equal(res.valid, true);
  assert.ok(res.spawnedSphere, 'Sphere should spawn when rainbowCharge reaches capacity');
  assert.equal(res.state.rainbowCharge, 1, 'Overflow charge should be preserved');

  // Now place a sphere at (3,3) next to a leaf at (3,4) and swap them
  const sBoard = createBoardFromLevel(
    makeBaseLevel({
      blockers: [{ row: 3, col: 3, kind: 'bonus_sphere' }],
    }),
  );
  sBoard.cells[3][4].piece = { id: 9999, kind: 'normal', color: 'leaf' };
  const leavesBefore = sBoard.cells
    .flat()
    .filter((c) => c.piece?.kind === 'normal' && c.piece.color === 'leaf').length;
  const swapRes = performSwap(sBoard, { row: 3, col: 3 }, { row: 3, col: 4 });
  assert.equal(swapRes.valid, true);
  assert.ok(swapRes.waves[0].cleared.filter((c) => c.color === 'leaf').length === leavesBefore);
});

test('double sphere removes at most 1 layer from 2-layer crates and does not chain bonuses', () => {
  const board = createBoardFromLevel(
    makeBaseLevel({
      goals: [{ id: 'g1', type: 'crate', target: 1, label: 'Cagettes' }],
      blockers: [
        { row: 3, col: 3, kind: 'bonus_sphere' },
        { row: 3, col: 4, kind: 'bonus_sphere' },
        { row: 0, col: 0, kind: 'crate2' },
        { row: 0, col: 1, kind: 'bonus_tempete' as never },
        { row: 1, col: 0, kind: 'bonus_eclat' },
        { row: 2, col: 2, kind: 'capsule' },
      ],
    }),
  );
  const res = performSwap(board, { row: 3, col: 3 }, { row: 3, col: 4 });
  assert.equal(res.valid, true);
  // 2-layer crate at (0,0) must have exactly 1 layer remaining (not wiped completely!)
  assert.equal(res.state.cells[0][0].crateLayers, 1);
  // Only the single double-sphere explosion event should occur (no chained eclat explosion!)
  assert.equal(res.waves[0].explosions.length, 1);
  // Capsule must still exist somewhere on board (not destroyed)
  const hasCapsule = res.state.cells.flat().some((c) => c.piece?.kind === 'capsule');
  assert.equal(hasCapsule, true);
});

test('goal achieved on the very last move results in victory, not defeat', () => {
  const layout = [
    'DBFBDFBF',
    'FDLFBDFD',
    'LLBLDFBL',
    'BFDFBFLD',
    'DFBLDFBF',
    'FDBFLDBD',
    'BDFDFBFL',
    'LBFDLDFB',
  ];
  const board = createBoardFromLevel(
    makeBaseLevel({
      moves: 1,
      initialLayout: layout,
      goals: [{ id: 'g1', type: 'collect', color: 'leaf', target: 3, label: 'Feuilles' }],
    }),
  );
  const res = performSwap(board, { row: 2, col: 3 }, { row: 2, col: 2 });
  assert.equal(res.valid, true);
  assert.equal(res.state.movesLeft, 0);
  assert.equal(res.state.status, 'won');
});

test('out of moves allows continuation (+5 moves once) and shovel refuses capsules', () => {
  const board = createBoardFromLevel(
    makeBaseLevel({
      moves: 1,
      goals: [{ id: 'g1', type: 'collect', color: 'leaf', target: 99, label: 'Feuilles' }],
      blockers: [
        { row: 4, col: 4, kind: 'bonus_eclat' },
        { row: 1, col: 1, kind: 'capsule' },
      ],
    }),
  );
  assert.equal(isValidShovelTarget(board, { row: 1, col: 1 }), false);
  const shovelRes = applyShovelTool(board, { row: 1, col: 1 });
  assert.equal(shovelRes.valid, false);

  const res = activateBonusAt(board, { row: 4, col: 4 });
  assert.equal(res.state.status, 'out_of_moves');

  const continued = grantExtraMoves(res.state);
  assert.ok(continued);
  assert.equal(continued!.movesLeft, 5);
  assert.equal(continued!.extraMovesUsed, true);
  assert.equal(continued!.status, 'playing');

  // Cannot grant extra moves a second time
  continued!.status = 'out_of_moves';
  assert.equal(grantExtraMoves(continued!), null);
});

test('breeze shuffle preserves crates, ropes, capsules, goals, and moves', () => {
  const board = createBoardFromLevel(
    makeBaseLevel({
      moves: 14,
      blockers: [
        { row: 2, col: 2, kind: 'crate2' },
        { row: 3, col: 3, kind: 'rope', color: 'berry' },
        { row: 1, col: 4, kind: 'capsule' },
      ],
    }),
  );
  board.goals[0].current = 4;
  const res = applyBreezeTool(board);
  assert.equal(res.valid, true);
  assert.equal(res.consumedMove, false);
  assert.equal(res.state.movesLeft, 14);
  assert.equal(res.state.goals[0].current, 4);
  assert.equal(res.state.cells[2][2].crateLayers, 2);
  assert.equal(res.state.cells[3][3].rope, true);
  assert.equal(res.state.cells[1][4].piece?.kind, 'capsule');
  assert.equal(findMatchGroups(res.state).length, 0);
});
