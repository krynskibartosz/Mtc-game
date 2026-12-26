import test from 'node:test';
import assert from 'node:assert/strict';
import {
  importProgressJson,
  parseAndValidateSave,
  saveProgress,
  STORAGE_KEY,
} from './storage';
import {
  completeHoneyHarvest,
  completeTaskTransaction,
  createInitialProgress,
  startLevelAttempt,
} from '../core/progression';
import { createBoardFromLevel } from '../core/board';
import { getLevelById } from '../data/levels';
import { TASKS } from '../data/world';

test('parseAndValidateSave rejects malformed discoveredSpecies entries like paquerette = {}', () => {
  const base = createInitialProgress(1000);
  const raw = JSON.parse(JSON.stringify(base));
  raw.discoveredSpecies.paquerette = {};
  assert.equal(parseAndValidateSave(raw, 2000), null);

  // Empty observationIds array or unknown observation ID must also fail
  const rawEmptyObs = JSON.parse(JSON.stringify(base));
  rawEmptyObs.discoveredSpecies.paquerette = { firstObservedAt: 1000, observationIds: [] };
  assert.equal(parseAndValidateSave(rawEmptyObs, 2000), null);

  const rawBadObs = JSON.parse(JSON.stringify(base));
  rawBadObs.discoveredSpecies.paquerette = { firstObservedAt: 1000, observationIds: ['unknown_obs'] };
  assert.equal(parseAndValidateSave(rawBadObs, 2000), null);

  // Unknown species ID
  const rawUnknownSp = JSON.parse(JSON.stringify(base));
  rawUnknownSp.discoveredSpecies.licorne = { firstObservedAt: 1000, observationIds: ['x'] };
  assert.equal(parseAndValidateSave(rawUnknownSp, 2000), null);
});

test('parseAndValidateSave rejects invalid activeAttempt (levelId 999, empty cells, bad dimensions)', () => {
  const base = createInitialProgress(1000);
  const board = createBoardFromLevel(getLevelById(2));
  const withAttempt = startLevelAttempt(base, 2, board, 1000).progress;

  // Valid round-trip first
  const ok = parseAndValidateSave(JSON.parse(JSON.stringify(withAttempt)), 2000);
  assert.ok(ok);
  assert.equal(ok!.activeAttempt?.levelId, 2);

  // Bad levelId 999
  const badLevel = JSON.parse(JSON.stringify(withAttempt));
  badLevel.activeAttempt.levelId = 999;
  badLevel.activeAttempt.board.levelId = 999;
  assert.equal(parseAndValidateSave(badLevel, 2000), null);

  // Empty cells array
  const emptyCells = JSON.parse(JSON.stringify(withAttempt));
  emptyCells.activeAttempt.board.cells = [];
  assert.equal(parseAndValidateSave(emptyCells, 2000), null);

  // Invalid piece color
  const badPiece = JSON.parse(JSON.stringify(withAttempt));
  badPiece.activeAttempt.board.cells[0][0].piece = { id: 1, kind: 'normal', color: 'neon' };
  assert.equal(parseAndValidateSave(badPiece, 2000), null);
});

test('parseAndValidateSave rejects unknown task/variant IDs and inconsistent harvest state', () => {
  const base = createInitialProgress(1000);

  const badTask = JSON.parse(JSON.stringify(base));
  badTask.completedTasks['Z99'] = { completedAt: 1000 };
  assert.equal(parseAndValidateSave(badTask, 2000), null);

  const badVariant = JSON.parse(JSON.stringify(base));
  badVariant.slotVariants['slot_ruche_1'] = 'ruche_inexistante';
  assert.equal(parseAndValidateSave(badVariant, 2000), null);

  const badHarvest = JSON.parse(JSON.stringify(base));
  badHarvest.apiary.harvestCompleted = true;
  badHarvest.apiary.honeyJars = [];
  assert.equal(parseAndValidateSave(badHarvest, 2000), null);

  const negativeStars = JSON.parse(JSON.stringify(base));
  negativeStars.stars = -1;
  assert.equal(parseAndValidateSave(negativeStars, 2000), null);
});

test('importProgressJson rejects malformed payloads cleanly while valid save with honey jar imports', () => {
  const badRes = importProgressJson('{"version":1,"discoveredSpecies":{"paquerette":{}}}');
  assert.equal(badRes.progress, null);
  assert.ok(badRes.error);

  const badSyntax = importProgressJson('{not-json');
  assert.equal(badSyntax.progress, null);
  assert.ok(badSyntax.error);

  let prog = createInitialProgress(1000);
  prog.stars = 20;
  for (const t of TASKS) {
    prog = completeTaskTransaction(prog, t.id, undefined, 2000).progress;
  }
  prog = completeHoneyHarvest(prog, 'first_harvest', 'premier_rucher', 'Miel du premier rucher', 3000).progress;

  const okRes = importProgressJson(JSON.stringify(prog), 4000);
  assert.ok(okRes.progress);
  assert.equal(okRes.error, undefined);
  assert.equal(okRes.progress!.apiary.honeyJars.length, 1);
  assert.equal(okRes.progress!.apiary.harvestCompleted, true);
});

test('saveProgress surfaces QuotaExceededError cleanly without crashing', () => {
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;
  let capturedKey = '';
  try {
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        setItem(key: string) {
          capturedKey = key;
          const err = new Error('QuotaExceededError: storage full');
          err.name = 'QuotaExceededError';
          throw err;
        },
      },
    };

    const res = saveProgress(createInitialProgress(1000));
    assert.equal(capturedKey, STORAGE_KEY);
    assert.equal(res.ok, false);
    assert.ok(res.error && res.error.includes('QuotaExceededError'));
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
    }
  }
});

test('parseAndValidateSave preserves legacy v1 settings and rejects invalid new settings fields', () => {
  const base = createInitialProgress(1000);
  const legacy = JSON.parse(JSON.stringify(base));
  // Simulate a pre-redesign v1 save with only soundEnabled and reducedMotion
  legacy.settings = {
    soundEnabled: false,
    reducedMotion: true,
  };

  const parsed = parseAndValidateSave(legacy, 2000);
  assert.ok(parsed, 'Legacy v1 save missing new settings fields must still load');
  assert.equal(parsed!.settings.soundEnabled, false);
  assert.equal(parsed!.settings.reducedMotion, true);
  assert.equal(parsed!.settings.controlMode, 'quick');
  assert.equal(parsed!.settings.autoHintsEnabled, true);
  assert.equal(parsed!.settings.hapticsEnabled, true);
  assert.equal(parsed!.settings.lowGraphicsQuality, false);

  // Explicit valid new settings round-trip
  const custom = JSON.parse(JSON.stringify(base));
  custom.settings.controlMode = 'tap_select';
  custom.settings.autoHintsEnabled = false;
  custom.settings.hapticsEnabled = false;
  custom.settings.lowGraphicsQuality = true;
  const parsedCustom = parseAndValidateSave(custom, 2000);
  assert.ok(parsedCustom);
  assert.equal(parsedCustom!.settings.controlMode, 'tap_select');
  assert.equal(parsedCustom!.settings.autoHintsEnabled, false);
  assert.equal(parsedCustom!.settings.hapticsEnabled, false);
  assert.equal(parsedCustom!.settings.lowGraphicsQuality, true);

  // Invalid controlMode or wrong boolean type must be rejected
  const badControl = JSON.parse(JSON.stringify(base));
  badControl.settings.controlMode = 'invalid_mode';
  assert.equal(parseAndValidateSave(badControl, 2000), null);

  const badHintFlag = JSON.parse(JSON.stringify(base));
  badHintFlag.settings.autoHintsEnabled = 'yes';
  assert.equal(parseAndValidateSave(badHintFlag, 2000), null);
});

