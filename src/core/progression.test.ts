import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllLevelsCompleted,
  buyExtraMovesTransaction,
  claimLevelVictory,
  completeHoneyHarvest,
  completeTaskTransaction,
  createInitialProgress,
  finalizeFailedOrAbandonedAttempt,
  getDiscoveredSpeciesCount,
  getPendingWorldObservations,
  getPostVictoryRecommendation,
  getWorldSpeciesPresence,
  isChapterOneComplete,
  LIFE_REGEN_MS,
  markColonyObserved,
  recordSpeciesObservation,
  resolveResumeState,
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

test('resolveResumeState unifies initial scene for playing, out_of_moves, lost, and won without double-crediting', () => {
  // 1) Mid-level playing attempt -> resumes directly on 'board'
  let prog = createInitialProgress(1000);
  const b2 = createBoardFromLevel(getLevelById(2));
  prog = startLevelAttempt(prog, 2, b2, 1000).progress;
  const rPlaying = resolveResumeState(prog, 1500);
  assert.equal(rPlaying.sceneMode, 'board');
  assert.equal(rPlaying.victorySummary, null);
  assert.equal(rPlaying.progress.activeAttempt?.levelId, 2);

  // 2) out_of_moves attempt -> stays on 'board' so defeat/continuation transition is NOT silently lost
  const bOut = createBoardFromLevel(getLevelById(2));
  bOut.hadValidMove = true;
  bOut.movesLeft = 0;
  bOut.status = 'out_of_moves';
  const progOut = startLevelAttempt(createInitialProgress(1000), 2, bOut, 1000).progress;
  const rOut = resolveResumeState(progOut, 1500);
  assert.equal(rOut.sceneMode, 'board');
  assert.equal(rOut.progress.activeAttempt?.board.status, 'out_of_moves');
  assert.equal(rOut.progress.lives, 5);

  // 3) Unclaimed won attempt -> claims once and returns victorySummary; second reload returns 'garden' with 0 extra stars
  const bWon = createBoardFromLevel(getLevelById(1));
  bWon.status = 'won';
  bWon.score = 1500;
  const progWon = startLevelAttempt(createInitialProgress(1000), 1, bWon, 1000).progress;
  const rWon1 = resolveResumeState(progWon, 2000);
  assert.equal(rWon1.sceneMode, 'board');
  assert.ok(rWon1.victorySummary);
  assert.equal(rWon1.victorySummary!.starsEarned, 1);
  assert.equal(rWon1.progress.stars, 1);
  assert.equal(rWon1.progress.coins, 250);

  const rWon2 = resolveResumeState(rWon1.progress, 2500);
  assert.equal(rWon2.sceneMode, 'garden');
  assert.equal(rWon2.victorySummary, null);
  assert.equal(rWon2.progress.activeAttempt, null);
  assert.equal(rWon2.progress.stars, 1);
  assert.equal(rWon2.progress.coins, 250);

  // 4) Explicitly lost attempt -> finalizes life debit cleanly and returns to 'garden'
  const bLost = createBoardFromLevel(getLevelById(2));
  bLost.hadValidMove = true;
  bLost.status = 'lost';
  const progLost = startLevelAttempt(createInitialProgress(1000), 2, bLost, 1000).progress;
  const rLost = resolveResumeState(progLost, 2000);
  assert.equal(rLost.sceneMode, 'garden');
  assert.equal(rLost.progress.activeAttempt, null);
  assert.equal(rLost.progress.lives, 4);
});

test('apiary A04 observation & A05 chapter completion gating wait for honey harvest jar', () => {
  let prog = createInitialProgress(1000);
  prog.stars = 20;
  for (const t of TASKS) {
    prog = completeTaskTransaction(prog, t.id, undefined, 2000).progress;
  }

  // After completing A04, markColonyObserved records colonyObserved
  assert.equal(prog.apiary.colonyObserved, false);
  prog = markColonyObserved(prog);
  assert.equal(prog.apiary.colonyObserved, true);

  // Even with all 15 tasks (including A05) paid, chapter 1 is NOT complete until honey harvest finishes
  assert.equal(isChapterOneComplete(prog), false);

  // Completing the harvest marks chapter 1 complete and creates 1 jar idempotently
  const h = completeHoneyHarvest(prog, 'first_harvest', 'fleurs_jardin', 'Miel de fleurs du jardin', 3000);
  assert.equal(h.created, true);
  assert.equal(isChapterOneComplete(h.progress), true);
  assert.equal(h.progress.apiary.honeyJars.length, 1);
});

test('living garden keeps discovered species visible without pending pins and separates Paon-du-jour stages', () => {
  let prog = createInitialProgress(1000);
  prog.stars = 10;
  prog = completeTaskTransaction(prog, 'J01', undefined, 1500).progress;

  // Before discovery: Paquerette is present AND pending observation
  let presence = getWorldSpeciesPresence(prog);
  assert.ok(presence.some((p) => p.speciesId === 'paquerette' && p.isPendingObservation === true));
  assert.equal(getPendingWorldObservations(prog).length, 1);

  // After discovery: Paquerette remains alive in garden with isPendingObservation = false
  prog = recordSpeciesObservation(prog, 'paquerette', 'paquerette_capitule', 2000).progress;
  presence = getWorldSpeciesPresence(prog);
  assert.ok(presence.some((p) => p.speciesId === 'paquerette' && p.isPendingObservation === false));
  assert.equal(getPendingWorldObservations(prog).length, 0);

  // Unlock up to S01 -> Paon-du-jour stage 1 (paon_chenilles) appears
  for (const id of ['J02', 'J03', 'J04', 'J05', 'S01']) {
    prog = completeTaskTransaction(prog, id, undefined, 2500).progress;
  }
  presence = getWorldSpeciesPresence(prog);
  const stage1 = presence.find((p) => p.speciesId === 'paon_du_jour');
  assert.ok(stage1);
  assert.equal(stage1!.observationId, 'paon_chenilles');
  assert.equal(stage1!.motionStyle, 'crawl');

  // Discover caterpillars, then unlock S02 -> adult butterfly stage (paon_adulte) appears with flutter motion
  prog = recordSpeciesObservation(prog, 'paon_du_jour', 'paon_chenilles', 3000).progress;
  prog = completeTaskTransaction(prog, 'S02', undefined, 3500).progress;
  presence = getWorldSpeciesPresence(prog);
  const paonEntries = presence.filter((p) => p.speciesId === 'paon_du_jour');
  assert.equal(paonEntries.length, 1);
  assert.equal(paonEntries[0].observationId, 'paon_adulte');
  assert.equal(paonEntries[0].isPendingObservation, true);
  assert.equal(paonEntries[0].motionStyle, 'flutter');
});

test('buyExtraMovesTransaction rejects at 99 coins and succeeds at exactly 100 coins', () => {
  const board = createBoardFromLevel(getLevelById(2));
  board.hadValidMove = true;
  board.movesLeft = 0;
  board.status = 'out_of_moves';

  let prog99 = createInitialProgress(1000);
  prog99.coins = 99;
  prog99 = startLevelAttempt(prog99, 2, board, 1000).progress;
  const fail99 = buyExtraMovesTransaction(prog99);
  assert.equal(fail99.ok, false);
  assert.equal(fail99.progress.coins, 99);
  assert.equal(fail99.progress.activeAttempt!.board.movesLeft, 0);

  let prog100 = createInitialProgress(1000);
  prog100.coins = 100;
  prog100 = startLevelAttempt(prog100, 2, board, 1000).progress;
  const ok100 = buyExtraMovesTransaction(prog100);
  assert.equal(ok100.ok, true);
  assert.equal(ok100.progress.coins, 0);
  assert.equal(ok100.progress.activeAttempt!.board.movesLeft, 5);
  assert.equal(ok100.progress.activeAttempt!.board.extraMovesUsed, true);
});

test('getPostVictoryRecommendation routes target task, harvest, chapter complete, and never promises level 21', () => {
  // 1) Target task J01 affordable with 1 star
  let prog = createInitialProgress(1000);
  prog.stars = 1;
  prog.completedLevels[1] = { bestScore: 1200, completedAt: 1000 };
  const recTargetOk = getPostVictoryRecommendation(prog, 1, 'J01');
  assert.equal(recTargetOk.kind, 'target_task');
  assert.equal(recTargetOk.targetTask?.id, 'J01');
  assert.equal(recTargetOk.nextLevelId, 2);

  // 2) Target task costing >=2 stars while player only has 1 star -> routes to next level with progress note
  const twoStarTask = TASKS.find((t) => t.starCost >= 2)!;
  assert.ok(twoStarTask);
  let prog2 = createInitialProgress(1000);
  prog2.stars = 20;
  for (const t of TASKS) {
    if (t.id === twoStarTask.id) break;
    prog2 = completeTaskTransaction(prog2, t.id, undefined, 1500).progress;
  }
  prog2.stars = 1;
  prog2.completedLevels[1] = { bestScore: 1000, completedAt: 1000 };
  const recNeedMore = getPostVictoryRecommendation(prog2, 1, twoStarTask.id);
  assert.equal(recNeedMore.kind, 'next_level');
  assert.equal(recNeedMore.nextLevelId, 2);
  assert.ok(recNeedMore.subtitleNote?.includes(`1/${twoStarTask.starCost}`));

  // 3) All 20 levels completed + all 15 tasks done, no harvest jar yet -> routes to harvest, never level 21
  let progAll = createInitialProgress(1000);
  for (const lv of LEVELS) {
    const b = createBoardFromLevel(lv);
    b.status = 'won';
    progAll = startLevelAttempt(progAll, lv.id, b, 1000 + lv.id).progress;
    progAll = claimLevelVictory(progAll, 2000 + lv.id).progress;
  }
  assert.equal(areAllLevelsCompleted(progAll), true);
  for (const t of TASKS) {
    progAll = completeTaskTransaction(progAll, t.id, undefined, 3000).progress;
  }
  const recHarvest = getPostVictoryRecommendation(progAll, 20, null);
  assert.equal(recHarvest.kind, 'harvest');
  assert.equal(recHarvest.nextLevelId, null);

  // 4) After harvest -> chapter complete -> garden + level_select, never level 21
  const harvested = completeHoneyHarvest(progAll, 'first_harvest', 'premier_rucher', 'Miel du premier rucher', 4000).progress;
  const recDone = getPostVictoryRecommendation(harvested, 20, null);
  assert.equal(recDone.kind, 'garden');
  assert.equal(recDone.secondaryAction, 'level_select');
  assert.equal(recDone.nextLevelId, null);
});

test('voluntary task spend applies chosen variant atomically once and never auto-records species', () => {
  let prog = createInitialProgress(1000);
  prog.stars = 3;

  // Complete J01 first (1 star)
  const tx1 = completeTaskTransaction(prog, 'J01', undefined, 1200);
  assert.equal(tx1.ok, true);
  assert.equal(tx1.progress.stars, 2);
  // Species observation is strictly optional — J01 alone must NOT record Pâquerette
  assert.equal(getDiscoveredSpeciesCount(tx1.progress), 0);
  assert.equal(tx1.progress.discoveredSpecies['paquerette'], undefined);

  // Re-submitting J01 (double-click) is rejected with zero extra star debit
  const tx1Dup = completeTaskTransaction(tx1.progress, 'J01', undefined, 1300);
  assert.equal(tx1Dup.ok, false);
  assert.equal(tx1Dup.progress.stars, 2);

  // Complete J02 (allée centrale) with an explicit chosen appearance variant in one atomic transaction
  const tx2 = completeTaskTransaction(tx1.progress, 'J02', 'allee_bois', 1400);
  assert.equal(tx2.ok, true);
  assert.equal(tx2.progress.stars, 1);
  assert.equal(tx2.progress.slotVariants['slot_allee'], 'allee_bois');

  // Re-observing Pâquerette twice records once and keeps count at 1
  const obs1 = recordSpeciesObservation(tx2.progress, 'paquerette', 'paquerette_capitule', 1500);
  assert.equal(obs1.isNewSpecies, true);
  assert.equal(getDiscoveredSpeciesCount(obs1.progress), 1);
  const obs2 = recordSpeciesObservation(obs1.progress, 'paquerette', 'paquerette_capitule', 1600);
  assert.equal(obs2.isNewSpecies, false);
  assert.equal(obs2.isNewObservation, false);
  assert.equal(getDiscoveredSpeciesCount(obs2.progress), 1);
});


