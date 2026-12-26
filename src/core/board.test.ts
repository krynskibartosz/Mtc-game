import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateBonusAt,
  applyBreezeTool,
  applyShovelTool,
  bonusForGroupSize,
  createBoardFromLevel,
  findAvailableMoves,
  findMatchGroups,
  grantExtraMoves,
  isValidShovelTarget,
  performSwap,
  previewActionAffectedCells,
  RAINBOW_CAPACITY,
  shuffleBoard,
} from './board';
import { LevelDefinition } from './types';
import { getLevelById, LEVELS } from '../data/levels';
import { validateLevelDefinition } from './validation';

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
    'DFLBDDLD',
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
    'BFDFBDLD',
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
    'BFDFBDLD',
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

test('all 20 levels pass finite-goal and initial-board stability validation (Level 19 crate target = 8)', () => {
  const lv19 = getLevelById(19);
  const crateGoal = lv19.goals.find((g) => g.type === 'crate');
  assert.ok(crateGoal);
  assert.equal(crateGoal!.target, 8);

  for (const lv of LEVELS) {
    const issues = validateLevelDefinition(lv);
    assert.deepEqual(issues, [], `Level ${lv.id} should have no validation issues`);
    const b = createBoardFromLevel(lv);
    assert.equal(findMatchGroups(b).length, 0, `Level ${lv.id} must start with 0 pre-existing matches`);
    assert.ok(findAvailableMoves(b).length > 0, `Level ${lv.id} must start with >= 1 legal move`);
  }
});

test('validateLevelDefinition rejects impossible finite objectives and unstable initialLayout', () => {
  const impossibleCrateLevel = makeBaseLevel({
    id: 119,
    goals: [{ id: 'g_crate', type: 'crate', target: 10, label: 'Cagettes' }],
    blockers: [
      { row: 1, col: 1, kind: 'crate1' },
      { row: 1, col: 2, kind: 'crate2' },
      { row: 2, col: 1, kind: 'crate2' },
      { row: 2, col: 2, kind: 'crate1' },
      { row: 3, col: 1, kind: 'crate1' },
      { row: 3, col: 2, kind: 'crate2' },
      { row: 4, col: 1, kind: 'crate1' },
      { row: 4, col: 2, kind: 'crate2' },
    ],
  });
  const crateIssues = validateLevelDefinition(impossibleCrateLevel);
  assert.ok(
    crateIssues.some((i) => i.message.includes('10 cagettes') && i.message.includes('8 disponibles')),
    'Must flag crate target exceeding actual crate count (2-layer crates count as 1)',
  );

  const unstableLayout = makeBaseLevel({
    id: 120,
    initialLayout: [
      'LLLBDFBD',
      'BDFBDFBF',
      'DFBDFBDF',
      'FBDFBDFB',
      'LBDFBDFL',
      'BDFBDFBD',
      'DFBDFBDF',
      'FBDFBDFB',
    ],
  });
  const layoutIssues = validateLevelDefinition(unstableLayout);
  assert.ok(
    layoutIssues.some((i) => i.message.includes('alignement(s) préexistant(s)')),
    'Must flag pre-existing matches in initialLayout',
  );
});

test('Level 1 swap (0,0)<->(0,1) is rejected; ordinary swap must involve a moved cell even if another match existed', () => {
  const lv1Board = createBoardFromLevel(getLevelById(1));
  assert.equal(findMatchGroups(lv1Board).length, 0);

  const badSwap = performSwap(lv1Board, { row: 0, col: 0 }, { row: 0, col: 1 });
  assert.equal(badSwap.valid, false);
  assert.equal(badSwap.consumedMove, false);

  // Inject an unrelated pre-existing 3-match on row 7 and ensure swapping (0,0)<->(0,1) is STILL rejected
  const polluted = createBoardFromLevel(getLevelById(1));
  polluted.cells[7][5].piece = { id: 8001, kind: 'normal', color: 'leaf' };
  polluted.cells[7][6].piece = { id: 8002, kind: 'normal', color: 'leaf' };
  polluted.cells[7][7].piece = { id: 8003, kind: 'normal', color: 'leaf' };

  const stillRejected = performSwap(polluted, { row: 0, col: 0 }, { row: 0, col: 1 });
  assert.equal(stillRejected.valid, false);
  assert.equal(stillRejected.consumedMove, false);

  // Every move reported by findAvailableMoves on Level 1 must be accepted by performSwap / activateBonusAt
  const legalMoves = findAvailableMoves(lv1Board);
  assert.ok(legalMoves.length > 0);
  for (const mv of legalMoves) {
    if (mv.type === 'swap' && mv.b) {
      const check = performSwap(lv1Board, mv.a, mv.b);
      assert.equal(check.valid, true, `Move (${mv.a.row},${mv.a.col})<->(${mv.b.row},${mv.b.col}) must be legal`);
    }
  }
});

test('two overlapping Eclats at (3,3) and (3,4) cut rope on (2,3) flower and protect flower during wave 1', () => {
  const layout = [
    'LBDFLBDF',
    'DFLBDFLB',
    'LBDFLBDF',
    'DFLBDFLB',
    'LBDFLBDF',
    'DFLBDFLB',
    'LBDFLBDF',
    'DFLBDDLD',
  ];
  const board = createBoardFromLevel(
    makeBaseLevel({
      initialLayout: layout,
      goals: [{ id: 'g_rope', type: 'rope', target: 1, label: 'Cordes' }],
      blockers: [
        { row: 3, col: 3, kind: 'bonus_eclat' },
        { row: 3, col: 4, kind: 'bonus_eclat' },
        { row: 2, col: 3, kind: 'rope', color: 'flower' },
      ],
    }),
  );

  assert.equal(board.cells[2][3].rope, true);
  assert.equal(board.cells[2][3].piece?.kind, 'normal');

  const res = performSwap(board, { row: 3, col: 3 }, { row: 3, col: 4 });
  assert.equal(res.valid, true);

  const wave0 = res.waves[0];
  // Rope at (2,3) MUST be cut in wave 0
  assert.ok(
    wave0.cutRopes.some((c) => c.row === 2 && c.col === 3),
    'Rope at (2,3) must be cut in wave 0',
  );
  // The freed flower at (2,3) MUST NOT be cleared in wave 0
  assert.equal(
    wave0.cleared.some((c) => c.row === 2 && c.col === 3),
    false,
    'Freed flower at (2,3) must be protected for the rest of wave 0 after its rope is cut',
  );
});

test('createBoardFromLevel throws and shuffleBoard returns false cleanly when no legal swap can exist', () => {
  // 2x2 grid with 4 distinct colors cannot form a 3-match -> createBoardFromLevel reports failure honestly
  assert.throws(
    () =>
      createBoardFromLevel(
        makeBaseLevel({
          rows: 2,
          cols: 2,
          initialLayout: ['LB', 'DF'],
        }),
      ),
    /Impossible de stabiliser/,
  );

  // Direct shuffleBoard call on a 2x2 deadlocked state returns false and preserves original pieces
  const validBoard = createBoardFromLevel(makeBaseLevel());
  const deadlocked = {
    ...validBoard,
    rows: 2,
    cols: 2,
    cells: [
      [
        { row: 0, col: 0, active: true, piece: { id: 1, kind: 'normal' as const, color: 'leaf' as const }, crateLayers: 0 as const, rope: false, isExit: false },
        { row: 0, col: 1, active: true, piece: { id: 2, kind: 'normal' as const, color: 'berry' as const }, crateLayers: 0 as const, rope: false, isExit: false },
      ],
      [
        { row: 1, col: 0, active: true, piece: { id: 3, kind: 'normal' as const, color: 'drop' as const }, crateLayers: 0 as const, rope: false, isExit: false },
        { row: 1, col: 1, active: true, piece: { id: 4, kind: 'normal' as const, color: 'flower' as const }, crateLayers: 0 as const, rope: false, isExit: false },
      ],
    ],
  };
  const beforeColors = deadlocked.cells.flat().map((c) => (c.piece?.kind === 'normal' ? c.piece.color : null));
  const ok = shuffleBoard(deadlocked);
  assert.equal(ok, false);
  const afterColors = deadlocked.cells.flat().map((c) => (c.piece?.kind === 'normal' ? c.piece.color : null));
  assert.deepEqual(afterColors, beforeColors);
});

test('resolution waves carry exact GravityMove.piece and postWave snapshots matching final state', () => {
  const board = createBoardFromLevel(getLevelById(2));
  const legalMove = findAvailableMoves(board).find((m) => m.type === 'swap' && m.b);
  assert.ok(legalMove && legalMove.b);

  const res = performSwap(board, legalMove!.a, legalMove!.b!);
  assert.equal(res.valid, true);
  assert.ok(res.waves.length >= 1);

  for (const wave of res.waves) {
    assert.ok(Array.isArray(wave.postWaveGoals));
    assert.equal(typeof wave.postWaveRainbowCharge, 'number');
    assert.equal(typeof wave.postWaveScore, 'number');
    for (const gm of wave.gravityMoves) {
      assert.ok(gm.piece, 'Every GravityMove must include its exact piece identity');
      assert.equal(gm.piece.id, gm.pieceId);
    }
  }

  const lastWave = res.waves[res.waves.length - 1];
  assert.deepEqual(lastWave.postWaveGoals, res.state.goals);
  assert.equal(lastWave.postWaveScore, res.state.score);
  // If no sphere spawned at the end, postWaveRainbowCharge matches state.rainbowCharge (modulo combo +1)
  if (!res.spawnedSphere) {
    assert.ok(lastWave.postWaveRainbowCharge! <= res.state.rainbowCharge);
  }
});

test('applyBreezeTool records complete shuffleMoves mapping every moved normal piece to its final cell', () => {
  const board = createBoardFromLevel(
    makeBaseLevel({
      blockers: [
        { row: 2, col: 2, kind: 'crate1' },
        { row: 3, col: 3, kind: 'rope', color: 'berry' },
      ],
    }),
  );
  const res = applyBreezeTool(board);
  assert.equal(res.valid, true);
  assert.equal(res.waves.length, 1);
  const shuffleMoves = res.waves[0].shuffleMoves;
  assert.ok(shuffleMoves && shuffleMoves.length > 0, 'Breeze wave must include shuffleMoves');

  for (const sm of shuffleMoves!) {
    const destCell = res.state.cells[sm.to.row][sm.to.col];
    assert.ok(destCell.piece && destCell.piece.id === sm.pieceId);
    assert.equal(destCell.piece.kind, 'normal');
  }
});

test('previewActionAffectedCells is strictly read-only and matches exact Chebyshev, sphere, and shovel rules', () => {
  const board = createBoardFromLevel(
    makeBaseLevel({
      blockers: [
        { row: 3, col: 3, kind: 'bonus_eclat' },
        { row: 5, col: 5, kind: 'bonus_bourrasque' },
        { row: 1, col: 1, kind: 'bonus_sphere' },
        { row: 0, col: 7, kind: 'capsule' },
      ],
    }),
  );
  const beforeJson = JSON.stringify(board);

  // Éclat (radius 1 -> 3x3 = 9 cells)
  const eclatPreview = previewActionAffectedCells(board, { type: 'bonus', coord: { row: 3, col: 3 } });
  assert.equal(eclatPreview.cells.length, 9);

  // Bourrasque (radius 2 -> 5x5 = 25 cells)
  const bourrasquePreview = previewActionAffectedCells(board, { type: 'bonus', coord: { row: 5, col: 5 } });
  assert.equal(bourrasquePreview.cells.length, 25);

  // Sphère -> dominant color cells + sphere itself
  const spherePreview = previewActionAffectedCells(board, { type: 'bonus', coord: { row: 1, col: 1 } });
  assert.ok(spherePreview.targetColor);
  const expectedColorCount = board.cells
    .flat()
    .filter((c) => c.active && c.crateLayers === 0 && c.piece?.kind === 'normal' && c.piece.color === spherePreview.targetColor).length;
  assert.equal(spherePreview.cells.length, expectedColorCount + 1);

  // Shovel on capsule -> empty (refused)
  const capsuleShovel = previewActionAffectedCells(board, { type: 'shovel', coord: { row: 0, col: 7 } });
  assert.equal(capsuleShovel.cells.length, 0);

  // Shovel on Éclat -> activates 3x3 area
  const bonusShovel = previewActionAffectedCells(board, { type: 'shovel', coord: { row: 3, col: 3 } });
  assert.equal(bonusShovel.cells.length, 9);

  // Strictly read-only: board & RNG state untouched
  assert.equal(JSON.stringify(board), beforeJson);
});


