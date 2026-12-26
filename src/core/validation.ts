import { LEVELS } from '../data/levels';
import { GARDEN_SLOTS, TASKS } from '../data/world';
import { SPECIES_LIST } from '../data/species';

export interface ValidationIssue {
  category: 'levels' | 'tasks' | 'species' | 'economy';
  message: string;
}

/**
 * Validates game content consistency before startup (Section 17):
 * - 20 levels exist with valid goals & rewards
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
    if (lv.goals.length === 0) {
      issues.push({ category: 'levels', message: `Niveau ${lv.id} sans objectif.` });
    }
    for (const g of lv.goals) {
      if (g.type === 'collect' && !g.color) {
        issues.push({ category: 'levels', message: `Niveau ${lv.id} objectif de collecte sans couleur.` });
      }
      if (g.type === 'capsule' && lv.exitCols.length === 0) {
        issues.push({ category: 'levels', message: `Niveau ${lv.id} a des capsules sans sorties définies.` });
      }
    }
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
