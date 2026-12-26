import {
  ActiveAttempt,
  BoardCell,
  BoardState,
  BoardStatus,
  BonusKind,
  CellPiece,
  ControlMode,
  GameProgress,
  GoalProgress,
  GoalType,
  HoneyJar,
  PIECE_COLOR_ORDER,
  PieceColor,
} from '../core/types';
import { createInitialProgress, SAVE_VERSION, syncLifeRegen } from '../core/progression';
import { LEVELS } from '../data/levels';
import { GARDEN_SLOTS, TASKS } from '../data/world';
import { SPECIES_BY_ID } from '../data/species';

export const STORAGE_KEY = 'biodex_jardins_du_vivant_save_v1';

const VALID_LEVEL_BY_ID = new Map(LEVELS.map((l) => [l.id, l]));
const VALID_TASK_IDS = new Set(TASKS.map((t) => t.id));
const VALID_SLOT_VARIANTS = new Map(
  GARDEN_SLOTS.filter((s) => s.variants && s.variants.length > 0).map((s) => [
    s.id,
    new Set(s.variants!.map((v) => v.id)),
  ]),
);
const VALID_COLORS = new Set<string>(PIECE_COLOR_ORDER);
const VALID_BONUSES = new Set<BonusKind>(['eclat', 'bourrasque', 'tourbillon', 'tempete', 'sphere']);
const VALID_GOAL_TYPES = new Set<GoalType>(['collect', 'crate', 'rope', 'capsule']);
const VALID_STATUSES = new Set<BoardStatus>(['playing', 'won', 'out_of_moves', 'lost']);
const VALID_JAR_LABELS = new Set<HoneyJar['labelId']>(['fleurs_jardin', 'trefle_soleil', 'premier_rucher']);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v) && v >= 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function validatePiece(raw: unknown): CellPiece | null | undefined {
  if (raw === null) return null;
  if (!isPlainObject(raw)) return undefined;
  if (!isNonNegInt(raw.id) || raw.id < 1) return undefined;

  if (raw.kind === 'normal') {
    if (typeof raw.color !== 'string' || !VALID_COLORS.has(raw.color)) return undefined;
    return { id: raw.id, kind: 'normal', color: raw.color as PieceColor };
  }
  if (raw.kind === 'bonus') {
    if (typeof raw.bonus !== 'string' || !VALID_BONUSES.has(raw.bonus as BonusKind)) return undefined;
    return { id: raw.id, kind: 'bonus', bonus: raw.bonus as BonusKind };
  }
  if (raw.kind === 'capsule') {
    return { id: raw.id, kind: 'capsule' };
  }
  return undefined;
}

function validateBoardState(raw: unknown, expectedLevelId: number): BoardState | null {
  if (!isPlainObject(raw)) return null;
  const level = VALID_LEVEL_BY_ID.get(expectedLevelId);
  if (!level) return null;

  if (raw.levelId !== expectedLevelId) return null;
  if (raw.rows !== level.rows || raw.cols !== level.cols) return null;

  if (!Array.isArray(raw.colors) || raw.colors.length === 0) return null;
  const colors: PieceColor[] = [];
  for (const c of raw.colors) {
    if (typeof c !== 'string' || !VALID_COLORS.has(c)) return null;
    colors.push(c as PieceColor);
  }

  if (!Array.isArray(raw.cells) || raw.cells.length !== level.rows) return null;
  const cells: BoardCell[][] = [];
  for (let r = 0; r < level.rows; r++) {
    const rawRow = raw.cells[r];
    if (!Array.isArray(rawRow) || rawRow.length !== level.cols) return null;
    const row: BoardCell[] = [];
    for (let c = 0; c < level.cols; c++) {
      const rawCell = rawRow[c];
      if (!isPlainObject(rawCell)) return null;
      if (rawCell.row !== r || rawCell.col !== c) return null;
      if (typeof rawCell.active !== 'boolean') return null;
      if (rawCell.crateLayers !== 0 && rawCell.crateLayers !== 1 && rawCell.crateLayers !== 2) return null;
      if (typeof rawCell.rope !== 'boolean' || typeof rawCell.isExit !== 'boolean') return null;
      const piece = validatePiece(rawCell.piece);
      if (piece === undefined) return null;
      // Crate cells cannot hold a piece or rope simultaneously
      if (rawCell.crateLayers > 0 && (piece !== null || rawCell.rope)) return null;
      // Roped cell must hold a piece
      if (rawCell.rope && piece === null) return null;
      row.push({
        row: r,
        col: c,
        active: rawCell.active,
        piece,
        crateLayers: rawCell.crateLayers,
        rope: rawCell.rope,
        isExit: rawCell.isExit,
      });
    }
    cells.push(row);
  }

  if (!Array.isArray(raw.goals) || raw.goals.length === 0) return null;
  const goals: GoalProgress[] = [];
  for (const g of raw.goals) {
    if (!isPlainObject(g)) return null;
    if (typeof g.id !== 'string' || !g.id.trim()) return null;
    if (typeof g.type !== 'string' || !VALID_GOAL_TYPES.has(g.type as GoalType)) return null;
    if (!isNonNegInt(g.target) || g.target < 1) return null;
    if (!isNonNegInt(g.current) || g.current > g.target) return null;
    if (typeof g.label !== 'string') return null;
    if (g.type === 'collect') {
      if (typeof g.color !== 'string' || !VALID_COLORS.has(g.color)) return null;
    } else if (g.color !== undefined) {
      if (typeof g.color !== 'string' || !VALID_COLORS.has(g.color)) return null;
    }
    goals.push({
      id: g.id,
      type: g.type as GoalType,
      color: g.color as PieceColor | undefined,
      target: g.target,
      current: g.current,
      label: g.label,
    });
  }

  if (!isNonNegInt(raw.movesLeft)) return null;
  if (!isNonNegInt(raw.score)) return null;
  if (!isNonNegInt(raw.rainbowCharge)) return null;
  if (!isNonNegInt(raw.rainbowCapacity) || raw.rainbowCapacity < 1) return null;
  if (!isNonNegInt(raw.nextPieceId) || raw.nextPieceId < 1) return null;
  if (!isFiniteNumber(raw.rngState)) return null;
  if (typeof raw.status !== 'string' || !VALID_STATUSES.has(raw.status as BoardStatus)) return null;
  if (typeof raw.extraMovesUsed !== 'boolean' || typeof raw.hadValidMove !== 'boolean') return null;
  if (!isNonNegInt(raw.capsulesRemainingToSpawn)) return null;

  return {
    levelId: expectedLevelId,
    rows: level.rows,
    cols: level.cols,
    colors,
    cells,
    goals,
    movesLeft: raw.movesLeft,
    score: raw.score,
    rainbowCharge: raw.rainbowCharge,
    rainbowCapacity: raw.rainbowCapacity,
    nextPieceId: raw.nextPieceId,
    rngState: raw.rngState,
    status: raw.status as BoardStatus,
    extraMovesUsed: raw.extraMovesUsed,
    hadValidMove: raw.hadValidMove,
    capsulesRemainingToSpawn: raw.capsulesRemainingToSpawn,
  };
}

/**
 * Strictly validates a raw JSON payload into a safe GameProgress object.
 * Rejects malformed IDs, missing observation arrays, out-of-range counters,
 * invalid honey jars, and corrupted activeAttempt boards so invalid imports
 * show an error and never corrupt live progression.
 */
export function parseAndValidateSave(raw: unknown, now: number = Date.now()): GameProgress | null {
  if (!isPlainObject(raw)) return null;
  if (raw.version !== SAVE_VERSION) return null;

  const base = createInitialProgress(now);

  if (!isNonNegInt(raw.stars)) return null;
  if (!isNonNegInt(raw.coins)) return null;
  if (!isNonNegInt(raw.maxLives) || raw.maxLives < 1 || raw.maxLives > 20) return null;
  if (!isNonNegInt(raw.lives) || raw.lives > raw.maxLives) return null;
  if (!isFiniteNumber(raw.lastLifeRegenAt)) return null;

  if (!isPlainObject(raw.tools)) return null;
  if (!isNonNegInt(raw.tools.shovel) || !isNonNegInt(raw.tools.breeze)) return null;
  const tools = {
    shovel: raw.tools.shovel,
    breeze: raw.tools.breeze,
  };

  if (!isPlainObject(raw.completedLevels)) return null;
  const completedLevels: GameProgress['completedLevels'] = {};
  for (const [k, v] of Object.entries(raw.completedLevels)) {
    const levelId = Number(k);
    if (!Number.isInteger(levelId) || !VALID_LEVEL_BY_ID.has(levelId)) return null;
    if (!isPlainObject(v) || !isNonNegInt(v.bestScore) || !isFiniteNumber(v.completedAt)) return null;
    completedLevels[levelId] = { bestScore: v.bestScore, completedAt: v.completedAt };
  }

  if (!isPlainObject(raw.completedTasks)) return null;
  const completedTasks: GameProgress['completedTasks'] = {};
  for (const [taskId, v] of Object.entries(raw.completedTasks)) {
    if (!VALID_TASK_IDS.has(taskId)) return null;
    if (!isPlainObject(v) || !isFiniteNumber(v.completedAt)) return null;
    completedTasks[taskId] = { completedAt: v.completedAt };
  }

  if (!isPlainObject(raw.slotVariants)) return null;
  const slotVariants: Record<string, string> = { ...base.slotVariants };
  for (const [slotId, variantId] of Object.entries(raw.slotVariants)) {
    const allowed = VALID_SLOT_VARIANTS.get(slotId);
    if (!allowed || typeof variantId !== 'string' || !allowed.has(variantId)) return null;
    slotVariants[slotId] = variantId;
  }

  if (!isPlainObject(raw.discoveredSpecies)) return null;
  const discoveredSpecies: GameProgress['discoveredSpecies'] = {};
  for (const [speciesId, v] of Object.entries(raw.discoveredSpecies)) {
    const sp = SPECIES_BY_ID[speciesId];
    if (!sp) return null;
    if (!isPlainObject(v)) return null;
    if (!isFiniteNumber(v.firstObservedAt)) return null;
    if (!Array.isArray(v.observationIds) || v.observationIds.length === 0) return null;
    const validObsIds = new Set(sp.game.observations.map((o) => o.id));
    const cleanedObs: string[] = [];
    for (const obsId of v.observationIds) {
      if (typeof obsId !== 'string' || !validObsIds.has(obsId)) return null;
      if (!cleanedObs.includes(obsId)) cleanedObs.push(obsId);
    }
    discoveredSpecies[speciesId] = {
      firstObservedAt: v.firstObservedAt,
      observationIds: cleanedObs,
    };
  }

  if (!isPlainObject(raw.apiary)) return null;
  if (typeof raw.apiary.colonyObserved !== 'boolean' || typeof raw.apiary.harvestCompleted !== 'boolean') return null;
  if (!Array.isArray(raw.apiary.honeyJars)) return null;
  const honeyJars: HoneyJar[] = [];
  const seenHarvestKeys = new Set<string>();
  for (const j of raw.apiary.honeyJars) {
    if (!isPlainObject(j)) return null;
    if (typeof j.id !== 'string' || !j.id.trim()) return null;
    if (typeof j.harvestKey !== 'string' || !j.harvestKey.trim()) return null;
    if (seenHarvestKeys.has(j.harvestKey)) return null;
    seenHarvestKeys.add(j.harvestKey);
    if (typeof j.labelId !== 'string' || !VALID_JAR_LABELS.has(j.labelId as HoneyJar['labelId'])) return null;
    if (typeof j.title !== 'string' || !j.title.trim()) return null;
    if (!isFiniteNumber(j.harvestedAt)) return null;
    honeyJars.push({
      id: j.id,
      harvestKey: j.harvestKey,
      labelId: j.labelId as HoneyJar['labelId'],
      title: j.title,
      harvestedAt: j.harvestedAt,
    });
  }
  // Consistency: harvestCompleted implies at least 1 recorded jar
  if (raw.apiary.harvestCompleted && honeyJars.length === 0) return null;
  const apiary: GameProgress['apiary'] = {
    colonyObserved: raw.apiary.colonyObserved,
    harvestCompleted: raw.apiary.harvestCompleted,
    honeyJars,
  };

  if (!isPlainObject(raw.settings)) return null;
  if (typeof raw.settings.soundEnabled !== 'boolean' || typeof raw.settings.reducedMotion !== 'boolean') return null;

  let controlMode: ControlMode = 'quick';
  if (raw.settings.controlMode !== undefined) {
    if (raw.settings.controlMode !== 'quick' && raw.settings.controlMode !== 'tap_select') return null;
    controlMode = raw.settings.controlMode;
  }

  let autoHintsEnabled = true;
  if (raw.settings.autoHintsEnabled !== undefined) {
    if (typeof raw.settings.autoHintsEnabled !== 'boolean') return null;
    autoHintsEnabled = raw.settings.autoHintsEnabled;
  }

  let hapticsEnabled = true;
  if (raw.settings.hapticsEnabled !== undefined) {
    if (typeof raw.settings.hapticsEnabled !== 'boolean') return null;
    hapticsEnabled = raw.settings.hapticsEnabled;
  }

  let lowGraphicsQuality = false;
  if (raw.settings.lowGraphicsQuality !== undefined) {
    if (typeof raw.settings.lowGraphicsQuality !== 'boolean') return null;
    lowGraphicsQuality = raw.settings.lowGraphicsQuality;
  }

  const settings = {
    soundEnabled: raw.settings.soundEnabled,
    reducedMotion: raw.settings.reducedMotion,
    controlMode,
    autoHintsEnabled,
    hapticsEnabled,
    lowGraphicsQuality,
  };

  // Validate optional activeAttempt strictly
  let activeAttempt: ActiveAttempt | null = null;
  if (raw.activeAttempt !== null && raw.activeAttempt !== undefined) {
    if (!isPlainObject(raw.activeAttempt)) return null;
    const att = raw.activeAttempt;
    if (typeof att.attemptId !== 'string' || !att.attemptId.trim()) return null;
    if (!isNonNegInt(att.levelId) || !VALID_LEVEL_BY_ID.has(att.levelId)) return null;
    if (typeof att.rewardClaimed !== 'boolean' || typeof att.lifeDebited !== 'boolean') return null;
    if (!isFiniteNumber(att.startedAt)) return null;
    const board = validateBoardState(att.board, att.levelId);
    if (!board) return null;
    activeAttempt = {
      attemptId: att.attemptId,
      levelId: att.levelId,
      board,
      rewardClaimed: att.rewardClaimed,
      lifeDebited: att.lifeDebited,
      startedAt: att.startedAt,
    };
  }

  const seenDialogues: Record<string, boolean> = {};
  if (raw.seenDialogues !== undefined) {
    if (!isPlainObject(raw.seenDialogues)) return null;
    for (const [k, v] of Object.entries(raw.seenDialogues)) {
      if (typeof v !== 'boolean') return null;
      seenDialogues[k] = v;
    }
  }

  return syncLifeRegen(
    {
      version: SAVE_VERSION,
      stars: raw.stars,
      coins: raw.coins,
      lives: raw.lives,
      maxLives: raw.maxLives,
      lastLifeRegenAt: raw.lastLifeRegenAt,
      tools,
      completedLevels,
      completedTasks,
      slotVariants,
      discoveredSpecies,
      apiary,
      activeAttempt,
      seenDialogues,
      settings,
    },
    now,
  );
}

function detectSystemReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function createInitialProgressForBrowser(now: number): GameProgress {
  const initial = createInitialProgress(now);
  if (detectSystemReducedMotion()) {
    initial.settings.reducedMotion = true;
  }
  return initial;
}

export function loadProgress(now: number = Date.now()): { progress: GameProgress; recoveredFromCorruption: boolean } {
  try {
    const rawStr = window.localStorage.getItem(STORAGE_KEY);
    if (!rawStr) {
      return { progress: createInitialProgressForBrowser(now), recoveredFromCorruption: false };
    }
    const parsed = JSON.parse(rawStr);
    const validated = parseAndValidateSave(parsed, now);
    if (!validated) {
      return { progress: createInitialProgressForBrowser(now), recoveredFromCorruption: true };
    }
    return { progress: validated, recoveredFromCorruption: false };
  } catch {
    return { progress: createInitialProgressForBrowser(now), recoveredFromCorruption: true };
  }
}

export interface SavePersistenceResult {
  ok: boolean;
  error?: string;
}

/**
 * Atomic single-key write: progression, tool stocks, and stable mid-attempt board state
 * are always persisted together. Surfaces errors clearly so the UI can warn the player
 * and offer an immediate in-memory JSON export.
 */
export function saveProgress(progress: GameProgress): SavePersistenceResult {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return { ok: true };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'stockage local indisponible';
    return {
      ok: false,
      error: `Impossible d’enregistrer automatiquement (${detail}). Exporte ta sauvegarde depuis les réglages pour ne rien perdre.`,
    };
  }
}

export function clearSavedProgress(): SavePersistenceResult {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Impossible d’effacer le stockage local.',
    };
  }
}

export function exportProgressJson(progress: GameProgress): string {
  return JSON.stringify(progress, null, 2);
}

export function importProgressJson(
  jsonText: string,
  now: number = Date.now(),
): { progress: GameProgress | null; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const validated = parseAndValidateSave(parsed, now);
    if (!validated) {
      return {
        progress: null,
        error: 'Sauvegarde BIODEX invalide : données corrompues, identifiants inconnus ou version incompatible.',
      };
    }
    return { progress: validated };
  } catch {
    return { progress: null, error: 'Le texte fourni n’est pas un JSON valide.' };
  }
}
