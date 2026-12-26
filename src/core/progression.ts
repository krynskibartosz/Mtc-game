import {
  ActiveAttempt,
  BoardState,
  GameProgress,
  HoneyJar,
  TaskDefinition,
  ToolKind,
} from './types';
import { GARDEN_SLOTS, TASKS } from '../data/world';
import { SPECIES_BY_ID, SPECIES_LIST } from '../data/species';
import { getLevelById, LEVELS } from '../data/levels';
import { EXTRA_MOVES_COST, grantExtraMoves } from './board';

export const SAVE_VERSION = 1 as const;
export const MAX_LIVES = 5;
export const LIFE_REGEN_MS = 30 * 60 * 1000; // 30 minutes
export const INITIAL_COINS = 200;
export const INITIAL_STARS = 0;

export function createInitialProgress(now: number = Date.now()): GameProgress {
  return {
    version: SAVE_VERSION,
    stars: INITIAL_STARS,
    coins: INITIAL_COINS,
    lives: MAX_LIVES,
    maxLives: MAX_LIVES,
    lastLifeRegenAt: now,
    tools: {
      shovel: 5,
      breeze: 5,
    },
    completedLevels: {},
    completedTasks: {},
    slotVariants: {
      slot_allee: 'allee_pierre',
      slot_prairie: 'prairie_pierre',
      slot_banc: 'banc_chene',
      slot_nichoir: 'nichoir_brut',
      slot_abri_apicole: 'abri_pin',
      slot_ruche_1: 'ruche_miel',
    },
    discoveredSpecies: {},
    apiary: {
      colonyObserved: false,
      harvestCompleted: false,
      honeyJars: [],
    },
    activeAttempt: null,
    seenDialogues: {},
    settings: {
      soundEnabled: true,
      reducedMotion: false,
      controlMode: 'quick',
      autoHintsEnabled: true,
      hapticsEnabled: true,
      lowGraphicsQuality: false,
    },
  };
}

/**
 * Recomputes life regeneration from saved timestamp without losing partial progress.
 */
export function syncLifeRegen(progress: GameProgress, now: number = Date.now()): GameProgress {
  if (progress.lives >= progress.maxLives) {
    return progress;
  }
  const elapsed = Math.max(0, now - progress.lastLifeRegenAt);
  const gained = Math.floor(elapsed / LIFE_REGEN_MS);
  if (gained <= 0) return progress;
  const nextLives = Math.min(progress.maxLives, progress.lives + gained);
  return {
    ...progress,
    lives: nextLives,
    lastLifeRegenAt: nextLives >= progress.maxLives ? now : progress.lastLifeRegenAt + gained * LIFE_REGEN_MS,
  };
}

export function msUntilNextLife(progress: GameProgress, now: number = Date.now()): number {
  if (progress.lives >= progress.maxLives) return 0;
  const elapsed = Math.max(0, now - progress.lastLifeRegenAt);
  const rem = LIFE_REGEN_MS - (elapsed % LIFE_REGEN_MS);
  return Math.max(0, rem);
}

/**
 * Highest playable level (1..20). Completing level N unlocks N+1.
 */
export function getNextUncompletedLevelId(progress: GameProgress): number {
  for (const level of LEVELS) {
    if (!progress.completedLevels[level.id]) {
      return level.id;
    }
  }
  return LEVELS[LEVELS.length - 1].id;
}

export function areAllLevelsCompleted(progress: GameProgress): boolean {
  return LEVELS.every((level) => Boolean(progress.completedLevels[level.id]));
}

export function getHighestUnlockedLevelId(progress: GameProgress): number {
  const completedIds = Object.keys(progress.completedLevels).map(Number);
  const maxDone = completedIds.length > 0 ? Math.max(...completedIds) : 0;
  return Math.min(LEVELS.length, maxDone + 1);
}

export function isZoneUnlocked(progress: GameProgress, zoneId: string): boolean {
  if (zoneId === 'jardin_retrouve') return true;
  if (zoneId === 'coin_sauvage') return Boolean(progress.completedTasks['J05']);
  if (zoneId === 'petit_rucher') return Boolean(progress.completedTasks['S05']);
  return false;
}

/**
 * Returns currently available (unlocked & not yet completed) tasks (max 3 shown naturally by DAG).
 */
export function getAvailableTasks(progress: GameProgress): TaskDefinition[] {
  return TASKS.filter((task) => {
    if (progress.completedTasks[task.id]) return false;
    return task.prerequisites.every((req) => Boolean(progress.completedTasks[req]));
  }).slice(0, 3);
}

export function hasAffordableTask(progress: GameProgress): boolean {
  return getAvailableTasks(progress).some((t) => progress.stars >= t.starCost);
}

/**
 * Starts a fresh level attempt and stores it atomically.
 * Does NOT debit a life upfront (life is debited only on confirmed defeat or abandon after first valid move).
 */
export function startLevelAttempt(
  progress: GameProgress,
  levelId: number,
  board: BoardState,
  now: number = Date.now(),
): { progress: GameProgress; error?: string } {
  const synced = syncLifeRegen(progress, now);
  if (synced.lives <= 0) {
    return { progress: synced, error: 'no_lives' };
  }
  const attempt: ActiveAttempt = {
    attemptId: `att_${levelId}_${now}_${Math.floor(Math.random() * 10000)}`,
    levelId,
    board,
    rewardClaimed: false,
    lifeDebited: false,
    startedAt: now,
  };
  return {
    progress: {
      ...synced,
      activeAttempt: attempt,
    },
  };
}

/**
 * Saves stable board snapshot atomically with tool consumption or board update.
 */
export function updateActiveAttemptBoard(
  progress: GameProgress,
  board: BoardState,
  consumedTool?: ToolKind,
): GameProgress {
  if (!progress.activeAttempt) return progress;
  const nextTools = { ...progress.tools };
  if (consumedTool) {
    if (nextTools[consumedTool] <= 0) return progress;
    nextTools[consumedTool] -= 1;
  }
  return {
    ...progress,
    tools: nextTools,
    activeAttempt: {
      ...progress.activeAttempt,
      board,
    },
  };
}

/**
 * Spends 100 coins to grant +5 extra moves on the current out-of-moves attempt (once per attempt).
 * Atomic: coin deduction and extra moves happen together.
 */
export function buyExtraMovesTransaction(progress: GameProgress): {
  progress: GameProgress;
  ok: boolean;
  reason?: string;
} {
  if (!progress.activeAttempt) return { progress, ok: false, reason: 'Aucune tentative active.' };
  if (progress.coins < EXTRA_MOVES_COST) {
    return { progress, ok: false, reason: 'Pas assez de pièces (100 requises).' };
  }
  const continuedBoard = grantExtraMoves(progress.activeAttempt.board);
  if (!continuedBoard) {
    return { progress, ok: false, reason: 'Prolongation déjà utilisée pour cette tentative.' };
  }
  return {
    ok: true,
    progress: {
      ...progress,
      coins: progress.coins - EXTRA_MOVES_COST,
      activeAttempt: {
        ...progress.activeAttempt,
        board: continuedBoard,
      },
    },
  };
}

/**
 * Claims victory rewards idempotently:
 * - First clear of a level awards +1 star & +50 coins ONCE ever.
 * - Replaying a completed level is training mode (0 stars, 0 coins, updates bestScore).
 * - Reloading or double-clicking a victory screen NEVER double-credits.
 */
export function claimLevelVictory(
  progress: GameProgress,
  now: number = Date.now(),
): {
  progress: GameProgress;
  starsEarned: number;
  coinsEarned: number;
  isFirstClear: boolean;
  alreadyClaimed: boolean;
} {
  const attempt = progress.activeAttempt;
  if (!attempt || attempt.board.status !== 'won') {
    return { progress, starsEarned: 0, coinsEarned: 0, isFirstClear: false, alreadyClaimed: true };
  }
  if (attempt.rewardClaimed) {
    return { progress, starsEarned: 0, coinsEarned: 0, isFirstClear: false, alreadyClaimed: true };
  }

  const levelDef = getLevelById(attempt.levelId);
  const existing = progress.completedLevels[attempt.levelId];
  const isFirstClear = !existing;
  const starsEarned = isFirstClear ? levelDef.rewardStars : 0;
  const coinsEarned = isFirstClear ? levelDef.rewardCoins : 0;

  const nextCompleted = {
    ...progress.completedLevels,
    [attempt.levelId]: {
      bestScore: Math.max(existing?.bestScore ?? 0, attempt.board.score),
      completedAt: existing?.completedAt ?? now,
    },
  };

  return {
    starsEarned,
    coinsEarned,
    isFirstClear,
    alreadyClaimed: false,
    progress: {
      ...progress,
      stars: progress.stars + starsEarned,
      coins: progress.coins + coinsEarned,
      completedLevels: nextCompleted,
      activeAttempt: {
        ...attempt,
        rewardClaimed: true,
      },
    },
  };
}

/**
 * Confirms defeat or abandons an active attempt.
 * Debits at most 1 life ONLY if the attempt was lost or abandoned after a first valid move,
 * and NEVER if rewardClaimed or lifeDebited is already true.
 */
export function finalizeFailedOrAbandonedAttempt(
  progress: GameProgress,
  now: number = Date.now(),
): { progress: GameProgress; lifeLost: boolean } {
  const synced = syncLifeRegen(progress, now);
  const attempt = synced.activeAttempt;
  if (!attempt) return { progress: synced, lifeLost: false };

  const shouldDebitLife =
    !attempt.lifeDebited &&
    !attempt.rewardClaimed &&
    attempt.board.status !== 'won' &&
    attempt.board.hadValidMove;

  let nextLives = synced.lives;
  let nextRegenAt = synced.lastLifeRegenAt;
  if (shouldDebitLife && nextLives > 0) {
    if (nextLives === synced.maxLives) {
      nextRegenAt = now;
    }
    nextLives -= 1;
  }

  return {
    lifeLost: shouldDebitLife,
    progress: {
      ...synced,
      lives: nextLives,
      lastLifeRegenAt: nextRegenAt,
      activeAttempt: null,
    },
  };
}

export function clearCompletedAttempt(progress: GameProgress): GameProgress {
  if (!progress.activeAttempt) return progress;
  return { ...progress, activeAttempt: null };
}

export function refillLivesDemo(progress: GameProgress, now: number = Date.now()): GameProgress {
  return {
    ...progress,
    lives: progress.maxLives,
    lastLifeRegenAt: now,
  };
}

/**
 * Atomic, idempotent task completion transaction.
 * Validates prerequisites, star cost, and non-duplication BEFORE any animation plays.
 */
export function completeTaskTransaction(
  progress: GameProgress,
  taskId: string,
  chosenVariantId?: string,
  now: number = Date.now(),
): { progress: GameProgress; ok: boolean; reason?: string; task?: TaskDefinition } {
  const task = TASKS.find((t) => t.id === taskId);
  if (!task) return { progress, ok: false, reason: 'Tâche introuvable.' };
  if (progress.completedTasks[taskId]) {
    return { progress, ok: false, reason: 'Tâche déjà accomplie.' };
  }
  const prereqsOk = task.prerequisites.every((p) => Boolean(progress.completedTasks[p]));
  if (!prereqsOk) {
    return { progress, ok: false, reason: 'Tâche précédente requise.' };
  }
  if (progress.stars < task.starCost) {
    return { progress, ok: false, reason: 'Pas assez d’étoiles.' };
  }

  const nextVariants = { ...progress.slotVariants };
  if (chosenVariantId) {
    const slot = GARDEN_SLOTS.find((s) => s.id === task.slotId);
    if (slot?.variants?.some((v) => v.id === chosenVariantId)) {
      nextVariants[task.slotId] = chosenVariantId;
    }
  }

  return {
    ok: true,
    task,
    progress: {
      ...progress,
      stars: progress.stars - task.starCost,
      completedTasks: {
        ...progress.completedTasks,
        [taskId]: { completedAt: now },
      },
      slotVariants: nextVariants,
    },
  };
}

/**
 * Free cosmetic appearance switch for an already restored slot.
 */
export function setSlotVariant(progress: GameProgress, slotId: string, variantId: string): GameProgress {
  const slot = GARDEN_SLOTS.find((s) => s.id === slotId);
  if (!slot || !slot.taskId || !progress.completedTasks[slot.taskId]) return progress;
  if (!slot.variants?.some((v) => v.id === variantId)) return progress;
  return {
    ...progress,
    slotVariants: {
      ...progress.slotVariants,
      [slotId]: variantId,
    },
  };
}

/**
 * Records a species observation in the Biodex.
 * Never duplicates species count; appends new observationId (e.g., Paon-du-jour chenilles -> adulte).
 */
export function recordSpeciesObservation(
  progress: GameProgress,
  speciesId: string,
  observationId: string,
  now: number = Date.now(),
): { progress: GameProgress; isNewSpecies: boolean; isNewObservation: boolean } {
  const sp = SPECIES_BY_ID[speciesId];
  if (!sp) return { progress, isNewSpecies: false, isNewObservation: false };
  const obs = sp.game.observations.find((o) => o.id === observationId);
  if (!obs) return { progress, isNewSpecies: false, isNewObservation: false };
  if (!progress.completedTasks[obs.requiredTaskId]) {
    return { progress, isNewSpecies: false, isNewObservation: false };
  }

  const existing = progress.discoveredSpecies[speciesId];
  if (!existing) {
    return {
      isNewSpecies: true,
      isNewObservation: true,
      progress: {
        ...progress,
        discoveredSpecies: {
          ...progress.discoveredSpecies,
          [speciesId]: {
            firstObservedAt: now,
            observationIds: [observationId],
          },
        },
      },
    };
  }

  if (existing.observationIds.includes(observationId)) {
    return { progress, isNewSpecies: false, isNewObservation: false };
  }

  return {
    isNewSpecies: false,
    isNewObservation: true,
    progress: {
      ...progress,
      discoveredSpecies: {
        ...progress.discoveredSpecies,
        [speciesId]: {
          ...existing,
          observationIds: [...existing.observationIds, observationId],
        },
      },
    },
  };
}

export interface VictorySummary {
  levelId: number;
  score: number;
  starsEarned: number;
  coinsEarned: number;
  isFirstClear: boolean;
}

/**
 * Single authoritative initial/imported scene decision for both React and Phaser:
 * - 'playing' or 'out_of_moves' resumes on 'board' (out_of_moves is never silently discarded).
 * - 'lost' finalizes defeat cleanly and returns to 'garden'.
 * - 'won' claims rewards ONCE if unclaimed (showing victory modal on 'board'), or clears an already-claimed
 *   attempt and returns to 'garden' without ever double-crediting.
 */
export function resolveResumeState(
  progress: GameProgress,
  now: number = Date.now(),
): {
  progress: GameProgress;
  sceneMode: 'garden' | 'board';
  victorySummary: VictorySummary | null;
} {
  const synced = syncLifeRegen(progress, now);
  const attempt = synced.activeAttempt;
  if (!attempt) {
    return { progress: synced, sceneMode: 'garden', victorySummary: null };
  }

  if (attempt.board.status === 'playing' || attempt.board.status === 'out_of_moves') {
    return { progress: synced, sceneMode: 'board', victorySummary: null };
  }

  if (attempt.board.status === 'lost') {
    const fin = finalizeFailedOrAbandonedAttempt(synced, now);
    return { progress: fin.progress, sceneMode: 'garden', victorySummary: null };
  }

  // status === 'won'
  if (!attempt.rewardClaimed) {
    const claimed = claimLevelVictory(synced, now);
    return {
      progress: claimed.progress,
      sceneMode: 'board',
      victorySummary: {
        levelId: attempt.levelId,
        score: attempt.board.score,
        starsEarned: claimed.starsEarned,
        coinsEarned: claimed.coinsEarned,
        isFirstClear: claimed.isFirstClear,
      },
    };
  }

  return {
    progress: clearCompletedAttempt(synced),
    sceneMode: 'garden',
    victorySummary: null,
  };
}

/**
 * Chapter 1 is truly complete only when all 15 tasks are done AND the first honey harvest jar is recorded.
 */
export function isChapterOneComplete(progress: GameProgress): boolean {
  return TASKS.every((t) => Boolean(progress.completedTasks[t.id])) && progress.apiary.harvestCompleted;
}

export interface WorldSpeciesPresence {
  key: string;
  speciesId: string;
  observationId: string;
  slotId: string;
  offsetX: number;
  offsetY: number;
  isPendingObservation: boolean;
  motionStyle: 'sway' | 'flutter' | 'hop' | 'crawl' | 'buzz';
}

function motionStyleForSpecies(speciesId: string, observationId: string): WorldSpeciesPresence['motionStyle'] {
  if (observationId === 'paon_chenilles') return 'crawl';
  if (speciesId === 'paon_du_jour') return 'flutter';
  if (speciesId === 'abeille_mellifere' || speciesId === 'bourdon' || speciesId === 'osmie') return 'buzz';
  if (speciesId === 'rougegorge' || speciesId === 'mesange' || speciesId === 'herisson') return 'hop';
  if (speciesId === 'coccinelle') return 'crawl';
  return 'sway';
}

/**
 * Returns every living species currently inhabiting the restored garden, separating
 * ongoing habitat presence from pending "new observation" markers.
 * Handles Paon-du-jour's two life stages (caterpillars -> adult butterfly) cleanly.
 */
export function getWorldSpeciesPresence(progress: GameProgress): WorldSpeciesPresence[] {
  const result: WorldSpeciesPresence[] = [];

  for (const sp of SPECIES_LIST) {
    const record = progress.discoveredSpecies[sp.id];
    const observedIds = Array.isArray(record?.observationIds) ? record.observationIds : [];
    const unlockedObs = sp.game.observations.filter((obs) => Boolean(progress.completedTasks[obs.requiredTaskId]));
    if (unlockedObs.length === 0) continue;

    if (sp.game.observations.length === 1) {
      const obs = unlockedObs[0];
      result.push({
        key: `${sp.id}_${obs.id}`,
        speciesId: sp.id,
        observationId: obs.id,
        slotId: obs.slotId,
        offsetX: obs.offsetX,
        offsetY: obs.offsetY,
        isPendingObservation: !observedIds.includes(obs.id),
        motionStyle: motionStyleForSpecies(sp.id, obs.id),
      });
    } else {
      // Multi-stage species (Paon-du-jour: caterpillars at S01 -> adult butterfly at S02):
      // Show every still-pending unlocked stage so no observation is missed,
      // and always keep the latest unlocked stage alive in the garden after discovery.
      const latestUnlocked = unlockedObs[unlockedObs.length - 1];
      for (const obs of unlockedObs) {
        const isPending = !observedIds.includes(obs.id);
        const isLatestStage = obs.id === latestUnlocked.id;
        if (isPending || isLatestStage) {
          result.push({
            key: `${sp.id}_${obs.id}`,
            speciesId: sp.id,
            observationId: obs.id,
            slotId: obs.slotId,
            offsetX: obs.offsetX,
            offsetY: obs.offsetY,
            isPendingObservation: isPending,
            motionStyle: motionStyleForSpecies(sp.id, obs.id),
          });
        }
      }
    }
  }

  return result;
}

/**
 * Returns all species observations currently available in the garden that haven't been tapped yet.
 */
export function getPendingWorldObservations(progress: GameProgress): Array<{
  speciesId: string;
  observationId: string;
  slotId: string;
  offsetX: number;
  offsetY: number;
}> {
  return getWorldSpeciesPresence(progress)
    .filter((p) => p.isPendingObservation)
    .map(({ speciesId, observationId, slotId, offsetX, offsetY }) => ({
      speciesId,
      observationId,
      slotId,
      offsetX,
      offsetY,
    }));
}

export function markColonyObserved(progress: GameProgress): GameProgress {
  if (!progress.completedTasks['A03']) return progress;
  if (progress.apiary.colonyObserved) return progress;
  return {
    ...progress,
    apiary: {
      ...progress.apiary,
      colonyObserved: true,
    },
  };
}

/**
 * Idempotent honey harvest transaction: cannot produce duplicate jars on double click or reload.
 */
export function completeHoneyHarvest(
  progress: GameProgress,
  harvestKey: string,
  labelId: HoneyJar['labelId'],
  title: string,
  now: number = Date.now(),
): { progress: GameProgress; created: boolean } {
  if (!progress.completedTasks['A05']) {
    return { progress, created: false };
  }
  if (progress.apiary.honeyJars.some((j) => j.harvestKey === harvestKey)) {
    return { progress, created: false };
  }
  const jar: HoneyJar = {
    id: `jar_${harvestKey}_${now}`,
    harvestKey,
    labelId,
    title,
    harvestedAt: now,
  };
  return {
    created: true,
    progress: {
      ...progress,
      apiary: {
        ...progress.apiary,
        colonyObserved: true,
        harvestCompleted: true,
        honeyJars: [...progress.apiary.honeyJars, jar],
      },
    },
  };
}

export function getDiscoveredSpeciesCount(progress: GameProgress): number {
  return Object.keys(progress.discoveredSpecies).length;
}

export type PostVictoryActionKind =
  | 'target_task'
  | 'any_task'
  | 'next_level'
  | 'harvest'
  | 'garden';

export interface PostVictoryRecommendation {
  kind: PostVictoryActionKind;
  primaryLabel: string;
  secondaryLabel: string;
  secondaryAction: 'next_level' | 'level_select' | 'garden' | 'tasks';
  nextLevelId: number | null;
  targetTask?: TaskDefinition;
  subtitleNote?: string;
}

function shortenTaskTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length <= 26) return trimmed;
  return `${trimmed.slice(0, 24).trimEnd()}…`;
}

/**
 * Deterministic post-victory primary & secondary action routing:
 * - Honors an explicit target task when player came from TasksModal to earn stars.
 * - Never promises a level beyond 20.
 * - Prioritizes first honey harvest once all 15 tasks are done.
 */
export function getPostVictoryRecommendation(
  progress: GameProgress,
  completedLevelId: number,
  targetTaskId?: string | null,
): PostVictoryRecommendation {
  const allLevelsDone = areAllLevelsCompleted(progress);
  const nextCandidate = allLevelsDone
    ? completedLevelId < LEVELS.length
      ? completedLevelId + 1
      : null
    : getNextUncompletedLevelId(progress);
  const allTasksDone = TASKS.every((t) => Boolean(progress.completedTasks[t.id]));

  // 1. Chapter 1 completely done (15 tasks + honey harvest jar recorded)
  if (isChapterOneComplete(progress)) {
    return {
      kind: 'garden',
      primaryLabel: 'Retrouver mon jardin',
      secondaryLabel: 'Choisir un niveau',
      secondaryAction: 'level_select',
      nextLevelId: nextCandidate,
    };
  }

  // 2. All 15 tasks done, honey harvest waiting at the apiary
  if (allTasksDone && !progress.apiary.harvestCompleted) {
    return {
      kind: 'harvest',
      primaryLabel: 'Préparer mon premier miel',
      secondaryLabel: 'Retrouver mon jardin',
      secondaryAction: 'garden',
      nextLevelId: nextCandidate,
      subtitleNote: 'Le petit rucher est prêt pour ta première récolte.',
    };
  }

  const availableTasks = getAvailableTasks(progress);
  const targetTask = targetTaskId ? availableTasks.find((t) => t.id === targetTaskId) : undefined;

  // 3. Player targeted a specific task
  if (targetTask) {
    if (progress.stars >= targetTask.starCost) {
      return {
        kind: 'target_task',
        primaryLabel: `Aménager : ${shortenTaskTitle(targetTask.title)}`,
        secondaryLabel: nextCandidate !== null ? `Niveau ${nextCandidate}` : 'Retrouver mon jardin',
        secondaryAction: nextCandidate !== null ? 'next_level' : 'garden',
        nextLevelId: nextCandidate,
        targetTask,
        subtitleNote: `Tu as les ${targetTask.starCost} étoile${targetTask.starCost > 1 ? 's' : ''} nécessaires.`,
      };
    }
    const missing = targetTask.starCost - progress.stars;
    if (nextCandidate !== null) {
      return {
        kind: 'next_level',
        primaryLabel: `Niveau suivant (${nextCandidate})`,
        secondaryLabel: 'Retour au jardin',
        secondaryAction: 'garden',
        nextLevelId: nextCandidate,
        targetTask,
        subtitleNote: `Objectif : ${targetTask.title} (${progress.stars}/${targetTask.starCost} étoiles, encore ${missing}).`,
      };
    }
  }

  // 4. Any available task is affordable
  if (hasAffordableTask(progress)) {
    return {
      kind: 'any_task',
      primaryLabel: 'Aménager mon jardin',
      secondaryLabel: nextCandidate !== null ? 'Niveau suivant' : 'Choisir un niveau',
      secondaryAction: nextCandidate !== null ? 'next_level' : 'level_select',
      nextLevelId: nextCandidate,
    };
  }

  // 5. Need more stars and another level is available
  if (nextCandidate !== null) {
    return {
      kind: 'next_level',
      primaryLabel: 'Niveau suivant',
      secondaryLabel: 'Retour au jardin',
      secondaryAction: 'garden',
      nextLevelId: nextCandidate,
    };
  }

  // 6. Fallback when all 20 levels completed
  return {
    kind: 'garden',
    primaryLabel: 'Retrouver mon jardin',
    secondaryLabel: 'Choisir un niveau',
    secondaryAction: 'level_select',
    nextLevelId: null,
  };
}

