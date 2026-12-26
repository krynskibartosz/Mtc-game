import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buyExtraMovesTransaction,
  claimLevelVictory,
  completeHoneyHarvest,
  completeTaskTransaction,
  createInitialProgress,
  finalizeFailedOrAbandonedAttempt,
  getDiscoveredSpeciesCount,
  LIFE_REGEN_MS,
  recordSpeciesObservation,
  setSlotVariant,
  startLevelAttempt,
  syncLifeRegen,
} from './progression';
import { validateGameData } from './validation';
import { createBoardFromLevel } from './board';
import { getLevelById, LEVELS } from '../data/levels';
import { TASKS } from '../data/world';
import { parseAndValidateSave } from '../persistence/storage';

test('all game data passes integrity validation (20 levels, 15 tasks = 20 stars, 12 species)', () => {
  const issues = validateGameData();
  assert.deepEqual(issues, []);
});

test('winning a level credits 1 star and 50 coins ONCE; reloading or replaying does not double-credit', () => {
  let prog = createInitialProgress(1000);
  const board = createBoardFromLevel(getLevelById(1));
  board.status = 'won';
  board.score = 1200;

  const started = startLevelAttempt(prog, 1, board, 1000);
  prog = started.progress;

  // First claim
  const firstClaim = claimLevelVictory(prog, 2000);
  assert.equal(firstClaim.starsEarned, 1);
  assert.equal(firstClaim.coinsEarned, 50);
  assert.equal(firstClaim.progress.stars, 1);
  assert.equal(firstClaim.progress.coins, 250);

  // Double-click / reload claim on same attempt -> 0 extra!
  const dupClaim = claimLevelVictory(firstClaim.progress, 2500);
  assert.equal(dupClaim.alreadyClaimed, true);
  assert.equal(dupClaim.starsEarned, 0);
  assert.equal(dupClaim.progress.stars, 1);

  // Replay completed level 1 in training mode -> 0 new stars!
  const replayBoard = createBoardFromLevel(getLevelById(1));
  replayBoard.status = 'won';
  replayBoard.score = 2000;
  const replayStart = startLevelAttempt(dupClaim.progress, 1, replayBoard, 3000);
  const replayClaim = claimLevelVictory(replayStart.progress, 3500);
  assert.equal(replayClaim.isFirstClear, false);
  assert.equal(replayClaim.starsEarned, 0);
  assert.equal(replayClaim.progress.stars, 1);
  assert.equal(replayClaim.progress.completedLevels[1].bestScore, 2000);
});

test('double clicking Aménager does not debit stars twice, and 20 stars complete all 15 tasks', () => {
  let prog = createInitialProgress(1000);
  // Earn all 20 stars by completing levels 1..20
  for (const lv of LEVELS) {
    const b = createBoardFromLevel(lv);
    b.status = 'won';
    prog = startLevelAttempt(prog, lv.id, b, 1000 + lv.id).progress;
    prog = claimLevelVictory(prog, 2000 + lv.id).progress;
  }
  assert.equal(prog.stars, 20);

  // Complete J01 once
  const tx1 = completeTaskTransaction(prog, 'J01', undefined, 5000);
  assert.equal(tx1.ok, true);
  assert.equal(tx1.progress.stars, 19);

  // Double click J01 -> rejected, stars unchanged
  const txDup = completeTaskTransaction(tx1.progress, 'J01', undefined, 5001);
  assert.equal(txDup.ok, false);
  assert.equal(txDup.progress.stars, 19);

  // Complete remaining 14 tasks in order
  prog = tx1.progress;
  for (const task of TASKS.slice(1)) {
    const res = completeTaskTransaction(prog, task.id, undefined, 6000);
    assert.equal(res.ok, true, `Task ${task.id} should succeed: ${res.reason}`);
    prog = res.progress;
  }
  assert.equal(prog.stars, 0, 'All 20 stars should cleanly cover all 15 mandatory tasks');
});

test('second observation of Paon-du-jour does not double species count', () => {
  let prog = createInitialProgress(1000);
  prog.stars = 10;
  // Unlock J01..J05 + S01 + S02
  for (const id of ['J01', 'J02', 'J03', 'J04', 'J05', 'S01', 'S02']) {
    prog = completeTaskTransaction(prog, id, undefined, 2000).progress;
  }

  const obs1 = recordSpeciesObservation(prog, 'paon_du_jour', 'paon_chenilles', 3000);
  assert.equal(obs1.isNewSpecies, true);
  assert.equal(getDiscoveredSpeciesCount(obs1.progress), 1);

  const obs2 = recordSpeciesObservation(obs1.progress, 'paon_du_jour', 'paon_adulte', 4000);
  assert.equal(obs2.isNewSpecies, false);
  assert.equal(obs2.isNewObservation, true);
  assert.equal(getDiscoveredSpeciesCount(obs2.progress), 1);
  assert.deepEqual(obs2.progress.discoveredSpecies['paon_du_jour'].observationIds, ['paon_chenilles', 'paon_adulte']);
});

test('honey harvest is idempotent across reloads and customization persists freely', () => {
  let prog = createInitialProgress(1000);
  prog.stars = 20;
  for (const task of TASKS) {
    prog = completeTaskTransaction(prog, task.id, undefined, 2000).progress;
  }

  // Free appearance switch on restored hive
  const customized = setSlotVariant(prog, 'slot_ruche_1', 'ruche_lagon');
  assert.equal(customized.slotVariants['slot_ruche_1'], 'ruche_lagon');
  assert.equal(customized.stars, 0);

  // Harvest once
  const h1 = completeHoneyHarvest(customized, 'first_harvest', 'premier_rucher', 'Miel du premier rucher', 5000);
  assert.equal(h1.created, true);
  assert.equal(h1.progress.apiary.honeyJars.length, 1);

  // Duplicate harvest attempt after reload -> ignored!
  const h2 = completeHoneyHarvest(h1.progress, 'first_harvest', 'fleurs_jardin', 'Doublon', 6000);
  assert.equal(h2.created, false);
  assert.equal(h2.progress.apiary.honeyJars.length, 1);

  // Round-trip save validation
  const reloaded = parseAndValidateSave(JSON.parse(JSON.stringify(h2.progress)), 7000);
  assert.ok(reloaded);
  assert.equal(reloaded!.slotVariants['slot_ruche_1'], 'ruche_lagon');
  assert.equal(reloaded!.apiary.honeyJars.length, 1);
});

test('out-of-moves continuation does not pre-debit a life; winning afterwards keeps all lives', () => {
  let prog = createInitialProgress(1000);
  const board = createBoardFromLevel(getLevelById(1));
  board.hadValidMove = true;
  board.movesLeft = 0;
  board.status = 'out_of_moves';

  prog = startLevelAttempt(prog, 1, board, 1000).progress;
  assert.equal(prog.lives, 5, 'Reaching 0 moves must not pre-debit a life');

  const ext = buyExtraMovesTransaction(prog);
  assert.equal(ext.ok, true);
  assert.equal(ext.progress.coins, 100);
  assert.equal(ext.progress.lives, 5);
  assert.equal(ext.progress.activeAttempt!.board.movesLeft, 5);

  // Win after continuation
  ext.progress.activeAttempt!.board.status = 'won';
  const win = claimLevelVictory(ext.progress, 2000);
  assert.equal(win.progress.lives, 5);

  // Confirming defeat on a failed attempt debits 1 life once, and regens after 30 min
  const failBoard = createBoardFromLevel(getLevelById(2));
  failBoard.hadValidMove = true;
  failBoard.status = 'out_of_moves';
  const failStart = startLevelAttempt(win.progress, 2, failBoard, 3000).progress;
  const afterFail = finalizeFailedOrAbandonedAttempt(failStart, 3500);
  assert.equal(afterFail.lifeLost, true);
  assert.equal(afterFail.progress.lives, 4);

  const regened = syncLifeRegen(afterFail.progress, 3500 + LIFE_REGEN_MS);
  assert.equal(regened.lives, 5);
});
