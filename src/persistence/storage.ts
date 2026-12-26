import { GameProgress } from '../core/types';
import { createInitialProgress, SAVE_VERSION, syncLifeRegen } from '../core/progression';

export const STORAGE_KEY = 'biodex_jardins_du_vivant_save_v1';

/**
 * Validates and migrates a raw JSON payload into a safe GameProgress object.
 * Guarantees the app never gets stuck on a corrupted save.
 */
export function parseAndValidateSave(raw: unknown, now: number = Date.now()): GameProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== SAVE_VERSION) return null;

  const base = createInitialProgress(now);

  const stars = typeof obj.stars === 'number' && Number.isFinite(obj.stars) && obj.stars >= 0 ? Math.floor(obj.stars) : base.stars;
  const coins = typeof obj.coins === 'number' && Number.isFinite(obj.coins) && obj.coins >= 0 ? Math.floor(obj.coins) : base.coins;
  const maxLives = typeof obj.maxLives === 'number' && obj.maxLives >= 1 ? Math.floor(obj.maxLives) : base.maxLives;
  const lives =
    typeof obj.lives === 'number' && Number.isFinite(obj.lives)
      ? Math.max(0, Math.min(maxLives, Math.floor(obj.lives)))
      : base.lives;
  const lastLifeRegenAt =
    typeof obj.lastLifeRegenAt === 'number' && Number.isFinite(obj.lastLifeRegenAt) ? obj.lastLifeRegenAt : now;

  const rawTools = (obj.tools && typeof obj.tools === 'object' ? obj.tools : {}) as Record<string, unknown>;
  const tools = {
    shovel: typeof rawTools.shovel === 'number' && rawTools.shovel >= 0 ? Math.floor(rawTools.shovel) : base.tools.shovel,
    breeze: typeof rawTools.breeze === 'number' && rawTools.breeze >= 0 ? Math.floor(rawTools.breeze) : base.tools.breeze,
  };

  const completedLevels =
    obj.completedLevels && typeof obj.completedLevels === 'object'
      ? (obj.completedLevels as GameProgress['completedLevels'])
      : {};

  const completedTasks =
    obj.completedTasks && typeof obj.completedTasks === 'object'
      ? (obj.completedTasks as GameProgress['completedTasks'])
      : {};

  const slotVariants =
    obj.slotVariants && typeof obj.slotVariants === 'object'
      ? { ...base.slotVariants, ...(obj.slotVariants as Record<string, string>) }
      : base.slotVariants;

  const discoveredSpecies =
    obj.discoveredSpecies && typeof obj.discoveredSpecies === 'object'
      ? (obj.discoveredSpecies as GameProgress['discoveredSpecies'])
      : {};

  const rawApiary = (obj.apiary && typeof obj.apiary === 'object' ? obj.apiary : {}) as Record<string, unknown>;
  const apiary: GameProgress['apiary'] = {
    colonyObserved: Boolean(rawApiary.colonyObserved),
    harvestCompleted: Boolean(rawApiary.harvestCompleted),
    honeyJars: Array.isArray(rawApiary.honeyJars) ? (rawApiary.honeyJars as GameProgress['apiary']['honeyJars']) : [],
  };

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<string, unknown>;
  const settings = {
    soundEnabled: typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : base.settings.soundEnabled,
    reducedMotion: typeof rawSettings.reducedMotion === 'boolean' ? rawSettings.reducedMotion : base.settings.reducedMotion,
  };

  // Validate optional saved activeAttempt (always saved only at a stable post-resolution state)
  let activeAttempt: GameProgress['activeAttempt'] = null;
  if (obj.activeAttempt && typeof obj.activeAttempt === 'object') {
    const att = obj.activeAttempt as Record<string, unknown>;
    if (
      typeof att.attemptId === 'string' &&
      typeof att.levelId === 'number' &&
      att.board &&
      typeof att.board === 'object' &&
      Array.isArray((att.board as Record<string, unknown>).cells)
    ) {
      activeAttempt = att as unknown as GameProgress['activeAttempt'];
    }
  }

  const seenDialogues =
    obj.seenDialogues && typeof obj.seenDialogues === 'object'
      ? (obj.seenDialogues as Record<string, boolean>)
      : {};

  return syncLifeRegen(
    {
      version: SAVE_VERSION,
      stars,
      coins,
      lives,
      maxLives,
      lastLifeRegenAt,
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

export function loadProgress(now: number = Date.now()): { progress: GameProgress; recoveredFromCorruption: boolean } {
  try {
    const rawStr = window.localStorage.getItem(STORAGE_KEY);
    if (!rawStr) {
      return { progress: createInitialProgress(now), recoveredFromCorruption: false };
    }
    const parsed = JSON.parse(rawStr);
    const validated = parseAndValidateSave(parsed, now);
    if (!validated) {
      return { progress: createInitialProgress(now), recoveredFromCorruption: true };
    }
    return { progress: validated, recoveredFromCorruption: false };
  } catch {
    return { progress: createInitialProgress(now), recoveredFromCorruption: true };
  }
}

/**
 * Atomic single-key write: progression, tool stocks, and stable mid-attempt board state
 * are always persisted together so a reload can never split an effect from its cost.
 */
export function saveProgress(progress: GameProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage quota or private mode fallback: keep in memory safely
  }
}

export function clearSavedProgress(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function exportProgressJson(progress: GameProgress): string {
  return JSON.stringify(progress, null, 2);
}

export function importProgressJson(jsonText: string, now: number = Date.now()): { progress: GameProgress | null; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const validated = parseAndValidateSave(parsed, now);
    if (!validated) {
      return { progress: null, error: 'Format de sauvegarde BIODEX invalide ou version incompatible.' };
    }
    return { progress: validated };
  } catch {
    return { progress: null, error: 'Le texte fourni n’est pas un JSON valide.' };
  }
}
