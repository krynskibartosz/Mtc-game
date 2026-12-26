import { LEVELS } from '../data/levels';
import { GARDEN_SLOTS, TASKS } from '../data/world';
import { SPECIES_LIST } from '../data/species';
import { createBoardFromLevel, findAvailableMoves, findMatchGroups } from './board';
import { LevelDefinition } from './types';

export interface ValidationIssue {
  category: 'levels' | 'tasks' | 'species' | 'economy';
  message: string;
}

/**
 * Validates finite objectives and initial board stability for a single LevelDefinition.
 * Exported so unit tests can directly verify rejection of impossible level configurations.
 */
export function validateLevelDefinition(lv: LevelDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (lv.goals.length === 0) {
    issues.push({ category: 'levels', message: `Niveau ${lv.id} sans objectif.` });
  }

  const isCellActive = (r: number, c: number) =>
    r >= 0 && r < lv.rows && c >= 0 && c < lv.cols && (lv.mask ? Boolean(lv.mask[r]?.[c]) : true);

  let reachableCrates = 0;
  let reachableRopes = 0;
  let initialCapsules = 0;
  const seenBlockerCoords = new Set<string>();

  for (const b of lv.blockers) {
    if (!isCellActive(b.row, b.col)) {
      issues.push({
        category: 'levels',
        message: `Niveau ${lv.id} : obstacle ${b.kind} hors case active (${b.row},${b.col}).`,
      });
      continue;
    }
    const coordKey = `${b.row},${b.col}`;
    if (seenBlockerCoords.has(coordKey)) {
      issues.push({
        category: 'levels',
        message: `Niveau ${lv.id} : deux obstacles superposés en (${b.row},${b.col}).`,
      });
    }
    seenBlockerCoords.add(coordKey);

    if (b.kind === 'crate1' || b.kind === 'crate2') reachableCrates++;
    else if (b.kind === 'rope') reachableRopes++;
    else if (b.kind === 'capsule') initialCapsules++;
  }

  const validExitCols = lv.exitCols.filter((c) => isCellActive(lv.rows - 1, c));
  const spawnableExitCols = validExitCols.filter((c) => isCellActive(0, c));

  for (const g of lv.goals) {
    if (g.target <= 0 || !Number.isInteger(g.target)) {
      issues.push({ category: 'levels', message: `Niveau ${lv.id} : objectif ${g.id} avec cible invalide (${g.target}).` });
    }
    if (g.type === 'collect') {
      if (!g.color || !lv.colors.includes(g.color)) {
        issues.push({ category: 'levels', message: `Niveau ${lv.id} : objectif de collecte sans couleur valide.` });
      }
    } else if (g.type === 'crate') {
      if (g.target > reachableCrates) {
        issues.push({
          category: 'levels',
          message: `Niveau ${lv.id} : demande ${g.target} cagettes mais seulement ${reachableCrates} disponibles.`,
        });
      }
    } else if (g.type === 'rope') {
      if (g.target > reachableRopes) {
        issues.push({
          category: 'levels',
          message: `Niveau ${lv.id} : demande ${g.target} cordes mais seulement ${reachableRopes} disponibles.`,
        });
      }
    } else if (g.type === 'capsule') {
      if (validExitCols.length === 0) {
        issues.push({ category: 'levels', message: `Niveau ${lv.id} a des capsules sans sorties actives en bas.` });
      }
      if (g.target > initialCapsules && spawnableExitCols.length === 0) {
        issues.push({
          category: 'levels',
          message: `Niveau ${lv.id} : demande ${g.target} capsules mais seulement ${initialCapsules} placées sans colonne d’apparition valide.`,
        });
      }
    }
  }

  // Validate explicit initialLayout has zero pre-existing matches BEFORE any fallback shuffle
  if (lv.initialLayout) {
    if (lv.initialLayout.length !== lv.rows || lv.initialLayout.some((row) => row.length !== lv.cols)) {
      issues.push({ category: 'levels', message: `Niveau ${lv.id} : dimensions initialLayout incohérentes.` });
    } else {
      // Check raw layout directly without fallback
      const rawBoard = createBoardFromLevel({ ...lv, initialLayout: undefined });
      const charMap: Record<string, LevelDefinition['colors'][number]> = {
        L: 'leaf',
        B: 'berry',
        D: 'drop',
        F: 'flower',
        S: 'seed',
      };
      for (let r = 0; r < lv.rows; r++) {
        for (let c = 0; c < lv.cols; c++) {
          const ch = lv.initialLayout[r][c];
          const color = charMap[ch];
          if (color && rawBoard.cells[r][c].active && rawBoard.cells[r][c].crateLayers === 0) {
            rawBoard.cells[r][c].piece = { id: r * lv.cols + c + 1, kind: 'normal', color };
          }
        }
      }
      const rawMatches = findMatchGroups(rawBoard);
      if (rawMatches.length > 0) {
        issues.push({
          category: 'levels',
          message: `Niveau ${lv.id} : initialLayout contient ${rawMatches.length} alignement(s) préexistant(s).`,
        });
      }
      if (findAvailableMoves(rawBoard).length === 0) {
        issues.push({
          category: 'levels',
          message: `Niveau ${lv.id} : initialLayout ne propose aucun coup légal.`,
        });
      }
    }
  }

  // Validate generated board stability (0 matches, >=1 legal move)
  try {
    const generated = createBoardFromLevel(lv);
    if (findMatchGroups(generated).length > 0) {
      issues.push({ category: 'levels', message: `Niveau ${lv.id} : grille générée instable (alignements préexistants).` });
    }
    if (findAvailableMoves(generated).length === 0) {
      issues.push({ category: 'levels', message: `Niveau ${lv.id} : grille générée sans coup légal.` });
    }
  } catch (err) {
    issues.push({
      category: 'levels',
      message: `Niveau ${lv.id} : échec génération grille (${err instanceof Error ? err.message : String(err)}).`,
    });
  }

  return issues;
}

/**
 * Validates game content consistency before startup (Section 17):
 * - 20 levels exist with valid finite goals, stable initial boards & rewards
 * - 15 tasks reference valid slots & prerequisites & sum to exact 20 stars
 * - 12 species reference existing unlock tasks and carry sourced natural facts
 */
export function validateGameData(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (LEVELS.length !== 20) {
    issues.push({ category: 'levels', message: `Attendu 20 niveaux, trouvé ${LEVELS.length}.` });
  }

  let totalRewardStars = 0;
  for (const lv of LEVELS) {
    totalRewardStars += lv.rewardStars;
    issues.push(...validateLevelDefinition(lv));
  }

  const slotIds = new Set(GARDEN_SLOTS.map((s) => s.id));
  const taskIds = new Set(TASKS.map((t) => t.id));
  let totalTaskStars = 0;

  for (const t of TASKS) {
    totalTaskStars += t.starCost;
    if (!slotIds.has(t.slotId)) {
      issues.push({ category: 'tasks', message: `Tâche ${t.id} pointe vers un emplacement inexistant (${t.slotId}).` });
    }
    for (const req of t.prerequisites) {
      if (!taskIds.has(req)) {
        issues.push({ category: 'tasks', message: `Tâche ${t.id} dépend d'une tâche inexistante (${req}).` });
      }
    }
  }

  if (totalTaskStars !== totalRewardStars || totalTaskStars !== 20) {
    issues.push({
      category: 'economy',
      message: `Déséquilibre étoiles : ${totalRewardStars} gagnables vs ${totalTaskStars} requises.`,
    });
  }

  const customizableCount = GARDEN_SLOTS.filter((s) => (s.variants?.length ?? 0) === 3).length;
  if (customizableCount < 6) {
    issues.push({
      category: 'tasks',
      message: `Au moins 6 emplacements personnalisables requis, trouvé ${customizableCount}.`,
    });
  }

  if (SPECIES_LIST.length !== 12) {
    issues.push({ category: 'species', message: `Attendu 12 espèces, trouvé ${SPECIES_LIST.length}.` });
  }

  for (const sp of SPECIES_LIST) {
    if (!taskIds.has(sp.game.requiredTaskId)) {
      issues.push({ category: 'species', message: `Espèce ${sp.id} liée à une tâche inexistante (${sp.game.requiredTaskId}).` });
    }
    if (!sp.nature.fact || !sp.nature.sourceUrl || !sp.nature.verifiedDate) {
      issues.push({ category: 'species', message: `Espèce ${sp.id} incomplète côté sources naturalistes.` });
    }
    for (const obs of sp.game.observations) {
      if (!taskIds.has(obs.requiredTaskId) || !slotIds.has(obs.slotId)) {
        issues.push({ category: 'species', message: `Observation ${obs.id} de ${sp.id} référence une tâche ou un emplacement invalide.` });
      }
    }
  }

  return issues;
}
