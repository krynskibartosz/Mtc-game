import {
  AreaBonusKind,
  BoardCell,
  BoardState,
  BonusExplosionEvent,
  BonusKind,
  CellCoord,
  CellPiece,
  GoalProgress,
  GravityMove,
  LevelDefinition,
  MoveResult,
  PIECE_COLOR_ORDER,
  PieceColor,
  ResolutionWave,
  ShuffleMove,
} from './types';
import { pickRandom, randomInt } from './rng';

export const RAINBOW_CAPACITY = 10;

export const BONUS_RADIUS: Record<AreaBonusKind, number> = {
  eclat: 1,
  bourrasque: 2,
  tourbillon: 3,
  tempete: 4,
};

export const BONUS_CHARGE_GAIN: Record<AreaBonusKind, number> = {
  eclat: 1,
  bourrasque: 2,
  tourbillon: 3,
  tempete: 4,
};

export const EXTRA_MOVES_AMOUNT = 5;
export const EXTRA_MOVES_COST = 100;

const CHAR_TO_COLOR: Record<string, PieceColor> = {
  L: 'leaf',
  B: 'berry',
  D: 'drop',
  F: 'flower',
  S: 'seed',
};

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

export function cloneBoardState(state: BoardState): BoardState {
  return {
    ...state,
    colors: [...state.colors],
    goals: state.goals.map((g) => ({ ...g })),
    cells: state.cells.map((row) =>
      row.map((cell) => ({
        ...cell,
        piece: cell.piece ? { ...cell.piece } : null,
      })),
    ),
  };
}

export function isAdjacent(a: CellCoord, b: CellCoord): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

function inBounds(state: BoardState, r: number, c: number): boolean {
  return r >= 0 && r < state.rows && c >= 0 && c < state.cols && state.cells[r][c].active;
}

function canSwapCell(cell: BoardCell): boolean {
  return cell.active && cell.crateLayers === 0 && !cell.rope && cell.piece !== null;
}

function isAreaBonus(piece: CellPiece | null): piece is { id: number; kind: 'bonus'; bonus: AreaBonusKind } {
  return piece !== null && piece.kind === 'bonus' && piece.bonus !== 'sphere';
}

function isSphere(piece: CellPiece | null): piece is { id: number; kind: 'bonus'; bonus: 'sphere' } {
  return piece !== null && piece.kind === 'bonus' && piece.bonus === 'sphere';
}

function isNormal(piece: CellPiece | null): piece is { id: number; kind: 'normal'; color: PieceColor } {
  return piece !== null && piece.kind === 'normal';
}

/**
 * Bonus power thresholds per Biodex spec:
 * 4 -> Éclat (r=1), 5 -> Bourrasque (r=2), 6 -> Tourbillon (r=3), 7+ -> Tempête (r=4).
 */
export function bonusForGroupSize(size: number): AreaBonusKind | null {
  if (size >= 7) return 'tempete';
  if (size === 6) return 'tourbillon';
  if (size === 5) return 'bourrasque';
  if (size === 4) return 'eclat';
  return null;
}

export interface MatchGroup {
  color: PieceColor;
  cells: CellCoord[];
}

/**
 * Finds all horizontal and vertical runs of >= 3 identical normal pieces,
 * then merges intersecting runs of the same color into deduplicated connected groups.
 */
export function findMatchGroups(state: BoardState): MatchGroup[] {
  const { rows, cols, cells } = state;
  const runMembers = new Map<string, PieceColor>();
  const adj = new Map<string, Set<string>>();

  const addRun = (coords: CellCoord[], color: PieceColor) => {
    for (let i = 0; i < coords.length; i++) {
      const k = keyOf(coords[i].row, coords[i].col);
      runMembers.set(k, color);
      if (!adj.has(k)) adj.set(k, new Set());
      if (i > 0) {
        const prev = keyOf(coords[i - 1].row, coords[i - 1].col);
        adj.get(k)!.add(prev);
        adj.get(prev)!.add(k);
      }
    }
  };

  // Horizontal runs
  for (let r = 0; r < rows; r++) {
    let run: CellCoord[] = [];
    let runColor: PieceColor | null = null;
    for (let c = 0; c <= cols; c++) {
      const cell = c < cols ? cells[r][c] : null;
      const color =
        cell && cell.active && cell.crateLayers === 0 && isNormal(cell.piece)
          ? cell.piece.color
          : null;
      if (color && color === runColor) {
        run.push({ row: r, col: c });
      } else {
        if (runColor && run.length >= 3) {
          addRun(run, runColor);
        }
        run = color ? [{ row: r, col: c }] : [];
        runColor = color;
      }
    }
  }

  // Vertical runs
  for (let c = 0; c < cols; c++) {
    let run: CellCoord[] = [];
    let runColor: PieceColor | null = null;
    for (let r = 0; r <= rows; r++) {
      const cell = r < rows ? cells[r][c] : null;
      const color =
        cell && cell.active && cell.crateLayers === 0 && isNormal(cell.piece)
          ? cell.piece.color
          : null;
      if (color && color === runColor) {
        run.push({ row: r, col: c });
      } else {
        if (runColor && run.length >= 3) {
          addRun(run, runColor);
        }
        run = color ? [{ row: r, col: c }] : [];
        runColor = color;
      }
    }
  }

  // Connected components among same-color matched cells
  const visited = new Set<string>();
  const groups: MatchGroup[] = [];

  for (const [startKey, color] of runMembers.entries()) {
    if (visited.has(startKey)) continue;
    const queue = [startKey];
    visited.add(startKey);
    const component: CellCoord[] = [];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const [rStr, cStr] = curr.split(',');
      component.push({ row: Number(rStr), col: Number(cStr) });
      const neighbors = adj.get(curr);
      if (neighbors) {
        for (const n of neighbors) {
          if (!visited.has(n) && runMembers.get(n) === color) {
            visited.add(n);
            queue.push(n);
          }
        }
      }
    }

    // Stable sort top-to-bottom, left-to-right for deterministic anchor rule
    component.sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));
    groups.push({ color, cells: component });
  }

  // Sort groups deterministically by their first cell
  groups.sort((a, b) => {
    const fa = a.cells[0];
    const fb = b.cells[0];
    return fa.row !== fb.row ? fa.row - fb.row : fa.col - fb.col;
  });

  return groups;
}

/**
 * Deterministic anchor choice for a newly formed bonus:
 * 1) Swap destination cell if inside the group
 * 2) Swap origin cell if inside the group
 * 3) First cell in row-major order (top-most, then left-most)
 */
function pickBonusAnchor(group: MatchGroup, preferred?: [CellCoord, CellCoord]): CellCoord {
  if (preferred) {
    const [from, to] = preferred;
    const matchTo = group.cells.find((c) => c.row === to.row && c.col === to.col);
    if (matchTo) return matchTo;
    const matchFrom = group.cells.find((c) => c.row === from.row && c.col === from.col);
    if (matchFrom) return matchFrom;
  }
  return group.cells[0];
}

function getChebyshevArea(state: BoardState, center: CellCoord, radius: number): CellCoord[] {
  const result: CellCoord[] = [];
  for (let r = Math.max(0, center.row - radius); r <= Math.min(state.rows - 1, center.row + radius); r++) {
    for (let c = Math.max(0, center.col - radius); c <= Math.min(state.cols - 1, center.col + radius); c++) {
      if (state.cells[r][c].active) {
        result.push({ row: r, col: c });
      }
    }
  }
  return result;
}

export function getMostAbundantColor(state: BoardState): PieceColor {
  const counts: Record<PieceColor, number> = {
    leaf: 0,
    berry: 0,
    drop: 0,
    flower: 0,
    seed: 0,
  };
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.cells[r][c];
      if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece)) {
        counts[cell.piece.color]++;
      }
    }
  }
  let bestColor: PieceColor = state.colors[0] ?? PIECE_COLOR_ORDER[0];
  let bestCount = -1;
  for (const color of PIECE_COLOR_ORDER) {
    if (!state.colors.includes(color)) continue;
    if (counts[color] > bestCount) {
      bestCount = counts[color];
      bestColor = color;
    }
  }
  return bestColor;
}

function createEmptyWave(state: BoardState): ResolutionWave {
  return {
    cleared: [],
    damagedCrates: [],
    cutRopes: [],
    createdBonuses: [],
    explosions: [],
    collectedCapsules: [],
    gravityMoves: [],
    shuffled: false,
    postWaveGoals: state.goals.map((g) => ({ ...g })),
    postWaveRainbowCharge: state.rainbowCharge,
    postWaveScore: state.score,
  };
}

function finalizeWaveSnapshot(wave: ResolutionWave, state: BoardState): void {
  wave.postWaveGoals = state.goals.map((g) => ({ ...g }));
  wave.postWaveRainbowCharge = state.rainbowCharge;
  wave.postWaveScore = state.score;
}

function captureNormalPositions(state: BoardState): Map<number, CellCoord> {
  const map = new Map<number, CellCoord>();
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const p = state.cells[r][c].piece;
      if (p && p.kind === 'normal') {
        map.set(p.id, { row: r, col: c });
      }
    }
  }
  return map;
}

function computeShuffleMoves(before: Map<number, CellCoord>, state: BoardState): ShuffleMove[] {
  const moves: ShuffleMove[] = [];
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const p = state.cells[r][c].piece;
      if (!p || p.kind !== 'normal') continue;
      const from = before.get(p.id);
      if (from) {
        moves.push({
          pieceId: p.id,
          piece: { ...p },
          from,
          to: { row: r, col: c },
        });
      }
    }
  }
  return moves;
}

export interface ActionPreviewResult {
  cells: CellCoord[];
  targetColor?: PieceColor;
  label?: string;
}

/**
 * Pure, read-only preview of the exact cells affected by a bonus activation,
 * bonus swap, or shovel target. Never mutates BoardState or RNG state.
 */
export function previewActionAffectedCells(
  state: BoardState,
  action:
    | { type: 'bonus'; coord: CellCoord; targetColor?: PieceColor }
    | { type: 'swap'; from: CellCoord; to: CellCoord }
    | { type: 'shovel'; coord: CellCoord },
): ActionPreviewResult {
  const seen = new Set<string>();
  const cells: CellCoord[] = [];
  const addCoord = (pt: CellCoord) => {
    if (!inBounds(state, pt.row, pt.col)) return;
    const k = keyOf(pt.row, pt.col);
    if (!seen.has(k)) {
      seen.add(k);
      cells.push(pt);
    }
  };

  const addSphereTargets = (targetColor: PieceColor) => {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece) && cell.piece.color === targetColor) {
          addCoord({ row: r, col: c });
        }
      }
    }
  };

  if (action.type === 'bonus') {
    if (!inBounds(state, action.coord.row, action.coord.col)) return { cells };
    const cell = state.cells[action.coord.row][action.coord.col];
    if (cell.crateLayers > 0 || cell.rope || !cell.piece || cell.piece.kind !== 'bonus') {
      return { cells };
    }
    addCoord(action.coord);
    if (cell.piece.bonus === 'sphere') {
      const targetColor = action.targetColor ?? getMostAbundantColor(state);
      addSphereTargets(targetColor);
      return { cells, targetColor };
    }
    const radius = BONUS_RADIUS[cell.piece.bonus];
    for (const pt of getChebyshevArea(state, action.coord, radius)) {
      addCoord(pt);
    }
    return { cells };
  }

  if (action.type === 'shovel') {
    if (!isValidShovelTarget(state, action.coord)) return { cells };
    const cell = state.cells[action.coord.row][action.coord.col];
    addCoord(action.coord);
    if (cell.crateLayers === 0 && !cell.rope && cell.piece?.kind === 'bonus') {
      if (cell.piece.bonus === 'sphere') {
        const targetColor = getMostAbundantColor(state);
        addSphereTargets(targetColor);
        return { cells, targetColor };
      }
      const radius = BONUS_RADIUS[cell.piece.bonus];
      for (const pt of getChebyshevArea(state, action.coord, radius)) {
        addCoord(pt);
      }
    }
    return { cells };
  }

  // swap preview
  if (!isAdjacent(action.from, action.to)) return { cells };
  if (!inBounds(state, action.from.row, action.from.col) || !inBounds(state, action.to.row, action.to.col)) {
    return { cells };
  }
  const cellA = state.cells[action.from.row][action.from.col];
  const cellB = state.cells[action.to.row][action.to.col];
  if (!canSwapCell(cellA) || !canSwapCell(cellB)) return { cells };

  const pA = cellA.piece!;
  const pB = cellB.piece!;

  if (isSphere(pA) && isSphere(pB)) {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.cells[r][c].active) addCoord({ row: r, col: c });
      }
    }
    return { cells };
  }
  if ((isSphere(pA) && isNormal(pB)) || (isSphere(pB) && isNormal(pA))) {
    const targetColor = isNormal(pA) ? pA.color : (pB as { color: PieceColor }).color;
    addCoord(action.from);
    addCoord(action.to);
    addSphereTargets(targetColor);
    return { cells, targetColor };
  }
  if ((isSphere(pA) && isAreaBonus(pB)) || (isSphere(pB) && isAreaBonus(pA))) {
    const bonusDest = isAreaBonus(pA) ? action.to : action.from;
    const bonusKind = isAreaBonus(pA) ? pA.bonus : (pB as { bonus: AreaBonusKind }).bonus;
    const targetColor = getMostAbundantColor(state);
    addCoord(action.from);
    addCoord(action.to);
    for (const pt of getChebyshevArea(state, bonusDest, BONUS_RADIUS[bonusKind])) {
      addCoord(pt);
    }
    addSphereTargets(targetColor);
    return { cells, targetColor };
  }
  if (isAreaBonus(pA) && isAreaBonus(pB)) {
    for (const pt of getChebyshevArea(state, action.to, BONUS_RADIUS[pA.bonus])) addCoord(pt);
    for (const pt of getChebyshevArea(state, action.from, BONUS_RADIUS[pB.bonus])) addCoord(pt);
    return { cells };
  }
  if ((isAreaBonus(pA) && isNormal(pB)) || (isAreaBonus(pB) && isNormal(pA))) {
    const bonusDest = isAreaBonus(pA) ? action.to : action.from;
    const bonusKind = isAreaBonus(pA) ? pA.bonus : (pB as { bonus: AreaBonusKind }).bonus;
    for (const pt of getChebyshevArea(state, bonusDest, BONUS_RADIUS[bonusKind])) addCoord(pt);
    return { cells };
  }
  return { cells };
}

function incrementGoal(state: BoardState, type: 'collect' | 'crate' | 'rope' | 'capsule', color?: PieceColor) {
  for (const g of state.goals) {
    if (g.type !== type) continue;
    if (type === 'collect' && g.color !== color) continue;
    if (g.current < g.target) {
      g.current += 1;
    }
  }
}

export function areAllGoalsComplete(state: BoardState): boolean {
  return state.goals.every((g) => g.current >= g.target);
}

function isSpecialSwapPair(a: CellPiece | null, b: CellPiece | null): boolean {
  if (!a || !b) return false;
  if (a.kind === 'capsule' || b.kind === 'capsule') return false;
  return a.kind === 'bonus' || b.kind === 'bonus';
}

function hasMatchInvolvingCells(state: BoardState, a: CellCoord, b: CellCoord): boolean {
  const groups = findMatchGroups(state);
  return groups.some((g) =>
    g.cells.some(
      (pt) => (pt.row === a.row && pt.col === a.col) || (pt.row === b.row && pt.col === b.col),
    ),
  );
}

/**
 * Checks whether at least one legal move exists on a stable board:
 * - Any tappable area bonus (unroped)
 * - Any swappable bonus/sphere with an adjacent non-capsule swappable cell
 * - Any adjacent swap creating a >=3 match involving at least one of the two moved cells
 */
export function findAvailableMoves(state: BoardState): Array<{ type: 'tap_bonus' | 'swap'; a: CellCoord; b?: CellCoord }> {
  const moves: Array<{ type: 'tap_bonus' | 'swap'; a: CellCoord; b?: CellCoord }> = [];
  const { rows, cols, cells } = state;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = cells[r][c];
      if (!canSwapCell(cell)) continue;

      if (isAreaBonus(cell.piece)) {
        moves.push({ type: 'tap_bonus', a: { row: r, col: c } });
      }

      const neighbors: CellCoord[] = [
        { row: r, col: c + 1 },
        { row: r + 1, col: c },
      ];
      for (const n of neighbors) {
        if (!inBounds(state, n.row, n.col)) continue;
        const other = cells[n.row][n.col];
        if (!canSwapCell(other)) continue;

        if (isSpecialSwapPair(cell.piece, other.piece)) {
          moves.push({ type: 'swap', a: { row: r, col: c }, b: n });
          continue;
        }

        // Standard match check on temporary swap (must involve at least one moved cell)
        if (isNormal(cell.piece) && isNormal(other.piece) && cell.piece.color === other.piece.color) {
          continue;
        }
        const temp = cell.piece;
        cell.piece = other.piece;
        other.piece = temp;
        const hasMatch = hasMatchInvolvingCells(state, { row: r, col: c }, n);
        other.piece = cell.piece;
        cell.piece = temp;

        if (hasMatch) {
          moves.push({ type: 'swap', a: { row: r, col: c }, b: n });
        }
      }
    }
  }

  return moves;
}

/**
 * Shuffles only admissible unroped normal pieces while preserving obstacles,
 * ropes, bonuses, capsules, goals, and move count.
 * Uses max 20 RNG attempts + deterministic fallback pair placement to guarantee a valid move.
 */
export function shuffleBoard(state: BoardState): boolean {
  const slots: CellCoord[] = [];
  const pieces: Array<{ id: number; kind: 'normal'; color: PieceColor }> = [];

  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.cells[r][c];
      if (cell.active && cell.crateLayers === 0 && !cell.rope && isNormal(cell.piece)) {
        slots.push({ row: r, col: c });
        pieces.push(cell.piece);
      }
    }
  }

  if (slots.length < 3) return false;

  const makesMatchAt = (r: number, c: number, color: PieceColor): boolean => {
    // Check horizontal run length through (r,c)
    let hCount = 1;
    for (let cc = c - 1; cc >= 0; cc--) {
      const cell = state.cells[r][cc];
      if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece) && cell.piece.color === color) hCount++;
      else break;
    }
    for (let cc = c + 1; cc < state.cols; cc++) {
      const cell = state.cells[r][cc];
      if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece) && cell.piece.color === color) hCount++;
      else break;
    }
    if (hCount >= 3) return true;

    // Check vertical run length through (r,c)
    let vCount = 1;
    for (let rr = r - 1; rr >= 0; rr--) {
      const cell = state.cells[rr][c];
      if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece) && cell.piece.color === color) vCount++;
      else break;
    }
    for (let rr = r + 1; rr < state.rows; rr++) {
      const cell = state.cells[rr][c];
      if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece) && cell.piece.color === color) vCount++;
      else break;
    }
    return vCount >= 3;
  };

  for (let attempt = 0; attempt < 24; attempt++) {
    // Fisher-Yates shuffle of the existing piece pool (preserves piece identities & color counts)
    const pool = [...pieces];
    for (let i = pool.length - 1; i > 0; i--) {
      const { value: j, nextState } = randomInt(state.rngState, i + 1);
      state.rngState = nextState;
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    // Clear admissible slots temporarily so constructive placement only checks placed + fixed roped neighbors
    for (const s of slots) {
      state.cells[s.row][s.col].piece = null;
    }

    // Place each slot choosing the first piece in pool that does not create a 3-match
    for (const s of slots) {
      let chosenIdx = pool.findIndex((p) => !makesMatchAt(s.row, s.col, p.color));
      if (chosenIdx === -1) chosenIdx = 0;
      const [chosen] = pool.splice(chosenIdx, 1);
      state.cells[s.row][s.col].piece = chosen;
    }

    // Repair pass: swap any remaining matched cells with a non-conflicting admissible slot
    for (let repair = 0; repair < 25; repair++) {
      const groups = findMatchGroups(state);
      if (groups.length === 0) break;
      const bad = groups[0].cells[0];
      const badCell = state.cells[bad.row][bad.col];
      if (!isNormal(badCell.piece) || badCell.rope) break;
      const badColor = badCell.piece.color;

      let repaired = false;
      for (const candidate of slots) {
        if (candidate.row === bad.row && candidate.col === bad.col) continue;
        const candCell = state.cells[candidate.row][candidate.col];
        if (!isNormal(candCell.piece) || candCell.piece.color === badColor) continue;
        const tmp: CellPiece | null = badCell.piece;
        badCell.piece = candCell.piece;
        candCell.piece = tmp;
        if (
          !makesMatchAt(bad.row, bad.col, (badCell.piece as { color: PieceColor }).color) &&
          !makesMatchAt(candidate.row, candidate.col, (candCell.piece as { color: PieceColor }).color)
        ) {
          repaired = true;
          break;
        }
        // Revert
        candCell.piece = badCell.piece;
        badCell.piece = tmp;
      }
      if (!repaired) break;
    }

    if (findMatchGroups(state).length === 0 && findAvailableMoves(state).length > 0) {
      return true;
    }
  }

  // Final deterministic fallback (bounded): re-color conflicting cells safely without reporting false success
  for (let pass = 0; pass < 8; pass++) {
    const groups = findMatchGroups(state);
    if (groups.length === 0) break;
    let changed = false;
    for (const g of groups) {
      for (const pt of g.cells) {
        const cell = state.cells[pt.row][pt.col];
        if (cell.active && cell.crateLayers === 0 && !cell.rope && isNormal(cell.piece)) {
          const alt = state.colors.find((c) => c !== g.color && !makesMatchAt(pt.row, pt.col, c));
          if (alt) {
            cell.piece = { ...cell.piece, color: alt };
            changed = true;
            break;
          }
        }
      }
    }
    if (!changed) break;
  }

  // Only report true if BOTH stability (0 matches) and playability (>=1 legal move) hold
  if (findMatchGroups(state).length === 0 && findAvailableMoves(state).length > 0) {
    return true;
  }

  // Restore original pieces if repair failed within bounds so we never falsely claim success
  for (let i = 0; i < slots.length; i++) {
    state.cells[slots[i].row][slots[i].col].piece = pieces[i];
  }
  return false;
}

/**
 * Generates an initial stable board for a LevelDefinition without pre-existing matches
 * and guaranteeing at least one valid move.
 */
export function createBoardFromLevel(level: LevelDefinition): BoardState {
  let rngState = level.seed || 12345;
  let nextPieceId = 1;

  const cells: BoardCell[][] = [];
  for (let r = 0; r < level.rows; r++) {
    const row: BoardCell[] = [];
    for (let c = 0; c < level.cols; c++) {
      const active = level.mask ? Boolean(level.mask[r]?.[c]) : true;
      row.push({
        row: r,
        col: c,
        active,
        piece: null,
        crateLayers: 0,
        rope: false,
        isExit: r === level.rows - 1 && level.exitCols.includes(c),
      });
    }
    cells.push(row);
  }

  // Place blockers first
  let initialCapsules = 0;
  for (const b of level.blockers) {
    if (b.row < 0 || b.row >= level.rows || b.col < 0 || b.col >= level.cols) continue;
    const cell = cells[b.row][b.col];
    if (!cell.active) continue;
    if (b.kind === 'crate1') {
      cell.crateLayers = 1;
    } else if (b.kind === 'crate2') {
      cell.crateLayers = 2;
    } else if (b.kind === 'rope') {
      cell.rope = true;
      if (b.color) {
        cell.piece = { id: nextPieceId++, kind: 'normal', color: b.color };
      }
    } else if (b.kind === 'capsule') {
      cell.piece = { id: nextPieceId++, kind: 'capsule' };
      initialCapsules++;
    } else if (b.kind === 'bonus_eclat') {
      cell.piece = { id: nextPieceId++, kind: 'bonus', bonus: 'eclat' };
    } else if (b.kind === 'bonus_bourrasque') {
      cell.piece = { id: nextPieceId++, kind: 'bonus', bonus: 'bourrasque' };
    } else if (b.kind === 'bonus_sphere') {
      cell.piece = { id: nextPieceId++, kind: 'bonus', bonus: 'sphere' };
    }
  }

  // Fill cells from initialLayout if provided, otherwise avoid immediate 3-in-a-row
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      const cell = cells[r][c];
      if (!cell.active || cell.crateLayers > 0 || cell.piece !== null) continue;

      const layoutChar = level.initialLayout?.[r]?.[c];
      if (layoutChar && CHAR_TO_COLOR[layoutChar]) {
        cell.piece = { id: nextPieceId++, kind: 'normal', color: CHAR_TO_COLOR[layoutChar] };
        continue;
      }

      // Filter colors that would immediately create a horizontal or vertical 3-match
      const forbidden = new Set<PieceColor>();
      if (c >= 2) {
        const p1 = cells[r][c - 1].piece;
        const p2 = cells[r][c - 2].piece;
        if (isNormal(p1) && isNormal(p2) && p1.color === p2.color) {
          forbidden.add(p1.color);
        }
      }
      if (r >= 2) {
        const p1 = cells[r - 1][c].piece;
        const p2 = cells[r - 2][c].piece;
        if (isNormal(p1) && isNormal(p2) && p1.color === p2.color) {
          forbidden.add(p1.color);
        }
      }
      const candidates = level.colors.filter((col) => !forbidden.has(col));
      const pool = candidates.length > 0 ? candidates : level.colors;
      const { item, nextState } = pickRandom(rngState, pool);
      rngState = nextState;
      cell.piece = { id: nextPieceId++, kind: 'normal', color: item };
    }
  }

  const capsuleGoal = level.goals.find((g) => g.type === 'capsule');
  const capsulesRemainingToSpawn = capsuleGoal ? Math.max(0, capsuleGoal.target - initialCapsules) : 0;

  const state: BoardState = {
    levelId: level.id,
    rows: level.rows,
    cols: level.cols,
    colors: [...level.colors],
    cells,
    goals: level.goals.map((g) => ({ ...g, current: 0 })),
    movesLeft: level.moves,
    score: 0,
    rainbowCharge: 0,
    rainbowCapacity: RAINBOW_CAPACITY,
    nextPieceId,
    rngState,
    status: 'playing',
    extraMovesUsed: false,
    hadValidMove: false,
    capsulesRemainingToSpawn,
  };

  if (findMatchGroups(state).length > 0 || findAvailableMoves(state).length === 0) {
    const stabilized = shuffleBoard(state);
    if (!stabilized) {
      throw new Error(`Impossible de stabiliser la grille initiale du niveau ${level.id}.`);
    }
  }

  return state;
}

/**
 * Applies gravity, refills empty active cells from top entry columns,
 * and collects any seed capsules that settle on bottom exit cells.
 */
function applyGravityAndRefill(state: BoardState): {
  gravityMoves: GravityMove[];
  collectedCapsules: Array<CellCoord & { pieceId: number }>;
} {
  const gravityMoves: GravityMove[] = [];
  const collectedCapsules: Array<CellCoord & { pieceId: number }> = [];

  // Repeat until no capsule is collected at exit (since collecting a capsule opens space above it!)
  let keepSettling = true;
  let safety = 0;

  while (keepSettling && safety < 20) {
    keepSettling = false;
    safety++;

    for (let c = 0; c < state.cols; c++) {
      // Solid crates and roped cells act as gravity barriers; process contiguous vertical segments between barriers
      let r = state.rows - 1;
      while (r >= 0) {
        // Skip barriers (inactive, crate, rope)
        while (
          r >= 0 &&
          (!state.cells[r][c].active || state.cells[r][c].crateLayers > 0 || state.cells[r][c].rope)
        ) {
          r--;
        }
        if (r < 0) break;

        const segmentBottom = r;
        while (
          r >= 0 &&
          state.cells[r][c].active &&
          state.cells[r][c].crateLayers === 0 &&
          !state.cells[r][c].rope
        ) {
          r--;
        }
        const segmentTop = r + 1;

        // Compact existing pieces downwards within [segmentTop..segmentBottom]
        let writeRow = segmentBottom;
        for (let readRow = segmentBottom; readRow >= segmentTop; readRow--) {
          const p = state.cells[readRow][c].piece;
          if (p !== null) {
            if (readRow !== writeRow) {
              state.cells[writeRow][c].piece = p;
              state.cells[readRow][c].piece = null;
              gravityMoves.push({
                pieceId: p.id,
                piece: { ...p },
                from: { row: readRow, col: c },
                to: { row: writeRow, col: c },
                isNew: false,
              });
            }
            writeRow--;
          }
        }

        // Only top-most segment touching row 0 (or unobstructed to top) spawns new pieces
        const canSpawnFromTop = segmentTop === 0;
        if (canSpawnFromTop) {
          let spawnOffset = 1;
          for (let fillRow = writeRow; fillRow >= segmentTop; fillRow--) {
            let newPiece: CellPiece;
            // Spawn remaining mission capsules on exit columns if needed
            const isExitCol = state.cells[state.rows - 1][c].isExit;
            if (
              state.capsulesRemainingToSpawn > 0 &&
              isExitCol &&
              fillRow === segmentTop &&
              state.movesLeft <= 12
            ) {
              state.capsulesRemainingToSpawn -= 1;
              newPiece = { id: state.nextPieceId++, kind: 'capsule' };
            } else {
              const { item, nextState } = pickRandom(state.rngState, state.colors);
              state.rngState = nextState;
              newPiece = { id: state.nextPieceId++, kind: 'normal', color: item };
            }

            state.cells[fillRow][c].piece = newPiece;
            gravityMoves.push({
              pieceId: newPiece.id,
              piece: { ...newPiece },
              from: { row: -spawnOffset, col: c },
              to: { row: fillRow, col: c },
              isNew: true,
            });
            spawnOffset++;
          }
        }
      }
    }

    // Check exit cells for settled capsules
    for (let c = 0; c < state.cols; c++) {
      const bottomCell = state.cells[state.rows - 1][c];
      if (bottomCell.isExit && bottomCell.piece && bottomCell.piece.kind === 'capsule') {
        collectedCapsules.push({
          row: bottomCell.row,
          col: bottomCell.col,
          pieceId: bottomCell.piece.id,
        });
        bottomCell.piece = null;
        incrementGoal(state, 'capsule');
        state.score += 250;
        keepSettling = true;
      }
    }
  }

  return { gravityMoves, collectedCapsules };
}

/**
 * Resolves a single hit wave on a set of target cells (from bonus activations or matches),
 * handling deduplication, chained area bonuses (each at most once), crate/rope damage (max 1 layer per wave),
 * and rainbow charge accumulation.
 */
interface WaveEffectContext {
  state: BoardState;
  wave: ResolutionWave;
  damagedThisWave: Set<string>;
  clearedThisWave: Set<string>;
  activatedBonusIds: Set<number>;
  protectedAnchorKeys: Set<string>;
  areaBonusesActivatedInAction: { count: number };
}

function hitCellOnce(ctx: WaveEffectContext, coord: CellCoord, allowChainBonus: boolean, queue: Array<{ row: number; col: number; bonus: BonusKind; targetColor?: PieceColor }>) {
  const { state, wave, damagedThisWave, clearedThisWave, activatedBonusIds, protectedAnchorKeys } = ctx;
  if (!inBounds(state, coord.row, coord.col)) return;
  const k = keyOf(coord.row, coord.col);
  if (protectedAnchorKeys.has(k)) return;
  // Once a crate layer or rope is damaged in this wave, protect the cell (and any newly freed piece) for the rest of the wave
  if (damagedThisWave.has(k)) return;

  const cell = state.cells[coord.row][coord.col];

  // 1) Crate: take at most 1 layer damage per wave
  if (cell.crateLayers > 0) {
    damagedThisWave.add(k);
    cell.crateLayers = (cell.crateLayers - 1) as 0 | 1;
    state.score += 40;
    wave.damagedCrates.push({ row: coord.row, col: coord.col, remainingLayers: cell.crateLayers });
    if (cell.crateLayers === 0) {
      incrementGoal(state, 'crate');
    }
    return;
  }

  // 2) Rope: cut rope once per wave, freeing the piece underneath without destroying it in the same wave
  if (cell.rope) {
    damagedThisWave.add(k);
    cell.rope = false;
    state.score += 35;
    wave.cutRopes.push({ row: coord.row, col: coord.col });
    incrementGoal(state, 'rope');
    return;
  }

  // 3) Piece
  const piece = cell.piece;
  if (!piece) return;
  if (piece.kind === 'capsule') return; // Capsules cannot be destroyed!

  if (piece.kind === 'bonus') {
    if (clearedThisWave.has(k)) return;
    clearedThisWave.add(k);
    const bKind = piece.bonus;
    const pId = piece.id;
    cell.piece = null;
    wave.cleared.push({ row: coord.row, col: coord.col, pieceId: pId, kind: 'bonus' });
    if (allowChainBonus && !activatedBonusIds.has(pId)) {
      activatedBonusIds.add(pId);
      queue.push({ row: coord.row, col: coord.col, bonus: bKind });
    }
    return;
  }

  // Normal piece
  if (clearedThisWave.has(k)) return;
  clearedThisWave.add(k);
  const color = piece.color;
  const pId = piece.id;
  cell.piece = null;
  state.score += 20;
  incrementGoal(state, 'collect', color);
  wave.cleared.push({ row: coord.row, col: coord.col, pieceId: pId, color, kind: 'normal' });
}

function drainBonusQueue(
  ctx: WaveEffectContext,
  queue: Array<{ row: number; col: number; bonus: BonusKind; targetColor?: PieceColor }>,
) {
  const { state, wave, areaBonusesActivatedInAction } = ctx;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.bonus === 'sphere') {
      const targetColor = current.targetColor ?? getMostAbundantColor(state);
      const affected: CellCoord[] = [];
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const cell = state.cells[r][c];
          if (cell.active && cell.crateLayers === 0 && isNormal(cell.piece) && cell.piece.color === targetColor) {
            affected.push({ row: r, col: c });
          }
        }
      }
      wave.explosions.push({
        row: current.row,
        col: current.col,
        bonus: 'sphere',
        radius: 0,
        targetColor,
        affected,
      });
      for (const pt of affected) {
        hitCellOnce(ctx, pt, true, queue);
      }
      state.score += 120;
    } else {
      const radius = BONUS_RADIUS[current.bonus];
      const area = getChebyshevArea(state, { row: current.row, col: current.col }, radius);
      wave.explosions.push({
        row: current.row,
        col: current.col,
        bonus: current.bonus,
        radius,
        affected: area,
      });
      // Rainbow charge gain from area bonus activation
      state.rainbowCharge += BONUS_CHARGE_GAIN[current.bonus];
      areaBonusesActivatedInAction.count += 1;
      state.score += 60 * radius;

      for (const pt of area) {
        hitCellOnce(ctx, pt, true, queue);
      }
    }
  }
}

/**
 * Resolves all match cascades after an initial wave (or from a fresh match swap)
 * until the board settles, then spawns a multicolor sphere if charge >= capacity,
 * checks win/loss, and shuffles if deadlocked.
 */
function finishResolutionLoop(
  state: BoardState,
  waves: ResolutionWave[],
  areaBonusesActivatedInAction: { count: number },
  initialSwap?: [CellCoord, CellCoord],
): { spawnedSphere?: CellCoord & { pieceId: number } } {
  let preferredAnchor = initialSwap;
  let cascadeGuard = 0;

  while (cascadeGuard < 40) {
    cascadeGuard++;
    const groups = findMatchGroups(state);
    if (groups.length === 0) break;

    const wave = createEmptyWave(state);
    wave.matchedCells = [];

    const damagedThisWave = new Set<string>();
    const clearedThisWave = new Set<string>();
    const activatedBonusIds = new Set<number>();
    const protectedAnchorKeys = new Set<string>();
    const bonusQueue: Array<{ row: number; col: number; bonus: BonusKind; targetColor?: PieceColor }> = [];

    const ctx: WaveEffectContext = {
      state,
      wave,
      damagedThisWave,
      clearedThisWave,
      activatedBonusIds,
      protectedAnchorKeys,
      areaBonusesActivatedInAction,
    };

    // Determine bonuses to create from each connected group first
    const plannedBonuses: Array<{ anchor: CellCoord; bonus: AreaBonusKind; color: PieceColor }> = [];
    for (const group of groups) {
      const bKind = bonusForGroupSize(group.cells.length);
      if (bKind) {
        const anchor = pickBonusAnchor(group, preferredAnchor);
        plannedBonuses.push({ anchor, bonus: bKind, color: group.color });
      }
    }

    // Collect orthogonal crate neighbors of all matched cells (deduplicated per wave)
    const adjacentCrates: CellCoord[] = [];
    const seenMatchedCells = new Set<string>();

    for (const group of groups) {
      for (const pt of group.cells) {
        const k = keyOf(pt.row, pt.col);
        if (seenMatchedCells.has(k)) continue;
        seenMatchedCells.add(k);
        wave.matchedCells.push({ row: pt.row, col: pt.col });

        hitCellOnce(ctx, pt, true, bonusQueue);

        const dirs = [
          { row: pt.row - 1, col: pt.col },
          { row: pt.row + 1, col: pt.col },
          { row: pt.row, col: pt.col - 1 },
          { row: pt.row, col: pt.col + 1 },
        ];
        for (const d of dirs) {
          if (inBounds(state, d.row, d.col) && state.cells[d.row][d.col].crateLayers > 0) {
            adjacentCrates.push(d);
          }
        }
      }
    }

    for (const cratePt of adjacentCrates) {
      hitCellOnce(ctx, cratePt, false, bonusQueue);
    }

    // Spawn newly created bonuses at their deterministic anchor (they survive this wave!)
    for (const pb of plannedBonuses) {
      const cell = state.cells[pb.anchor.row][pb.anchor.col];
      if (!cell.rope && cell.crateLayers === 0) {
        const pieceId = state.nextPieceId++;
        cell.piece = { id: pieceId, kind: 'bonus', bonus: pb.bonus };
        protectedAnchorKeys.add(keyOf(pb.anchor.row, pb.anchor.col));
        wave.createdBonuses.push({ row: pb.anchor.row, col: pb.anchor.col, bonus: pb.bonus, pieceId });
      }
    }

    // Drain any chained bonus activations
    drainBonusQueue(ctx, bonusQueue);

    // Apply gravity & refill
    const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
    wave.gravityMoves = gravityMoves;
    wave.collectedCapsules = collectedCapsules;
    finalizeWaveSnapshot(wave, state);

    waves.push(wave);
    preferredAnchor = undefined;
  }

  // Multi-bonus combo supplement (+1 charge if >= 2 area bonuses triggered in the same player action)
  if (areaBonusesActivatedInAction.count >= 2) {
    state.rainbowCharge += 1;
  }

  // Spawn Floraison multicolore sphere at a stable step (max 1 per player action; overflow kept)
  let spawnedSphere: (CellCoord & { pieceId: number }) | undefined;
  if (state.rainbowCharge >= state.rainbowCapacity) {
    const admissible: CellCoord[] = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.active && cell.crateLayers === 0 && !cell.rope && isNormal(cell.piece)) {
          admissible.push({ row: r, col: c });
        }
      }
    }
    if (admissible.length > 0) {
      const { item, nextState } = pickRandom(state.rngState, admissible);
      state.rngState = nextState;
      const pieceId = state.nextPieceId++;
      state.cells[item.row][item.col].piece = { id: pieceId, kind: 'bonus', bonus: 'sphere' };
      state.rainbowCharge -= state.rainbowCapacity;
      spawnedSphere = { row: item.row, col: item.col, pieceId };
    }
  }

  // Evaluate victory BEFORE defeat (goal reached on last move = victory!)
  if (areAllGoalsComplete(state)) {
    state.status = 'won';
    return { spawnedSphere };
  }

  if (state.movesLeft <= 0) {
    state.status = 'out_of_moves';
    return { spawnedSphere };
  }

  // Check for deadlock and shuffle without costing a move or losing mission items
  if (findAvailableMoves(state).length === 0) {
    const beforeShuffle = captureNormalPositions(state);
    const didShuffle = shuffleBoard(state);
    if (didShuffle) {
      const shuffleWave = createEmptyWave(state);
      shuffleWave.shuffled = true;
      shuffleWave.shuffleMoves = computeShuffleMoves(beforeShuffle, state);
      finalizeWaveSnapshot(shuffleWave, state);
      waves.push(shuffleWave);
    }
  }

  return { spawnedSphere };
}

/**
 * Executes a player swap between two cells. Pure function returning a new BoardState + MoveResult.
 */
export function performSwap(prevState: BoardState, from: CellCoord, to: CellCoord): MoveResult {
  if (prevState.status !== 'playing') {
    return { valid: false, reason: 'La partie est terminée.', consumedMove: false, waves: [], state: prevState };
  }
  if (!isAdjacent(from, to)) {
    return { valid: false, reason: 'Cases non adjacentes.', consumedMove: false, waves: [], state: prevState };
  }
  if (!inBounds(prevState, from.row, from.col) || !inBounds(prevState, to.row, to.col)) {
    return { valid: false, reason: 'Case hors plateau.', consumedMove: false, waves: [], state: prevState };
  }

  const state = cloneBoardState(prevState);
  const cellA = state.cells[from.row][from.col];
  const cellB = state.cells[to.row][to.col];

  if (!canSwapCell(cellA) || !canSwapCell(cellB)) {
    return { valid: false, reason: 'Case bloquée.', consumedMove: false, waves: [], state: prevState };
  }

  const pieceA = cellA.piece!;
  const pieceB = cellB.piece!;

  // Perform the swap
  cellA.piece = pieceB;
  cellB.piece = pieceA;

  const waves: ResolutionWave[] = [];
  const areaBonusesActivatedInAction = { count: 0 };

  // Case 1: Sphere + Sphere -> atomic single-layer sweep across entire board!
  // Removes bonuses without triggering chains; damages each crate/rope at most 1 layer; leaves capsules intact.
  if (isSphere(pieceA) && isSphere(pieceB)) {
    state.movesLeft -= 1;
    state.hadValidMove = true;

    const wave = createEmptyWave(state);

    const damagedThisWave = new Set<string>();
    const clearedThisWave = new Set<string>();
    const activatedBonusIds = new Set<number>([pieceA.id, pieceB.id]);
    const ctx: WaveEffectContext = {
      state,
      wave,
      damagedThisWave,
      clearedThisWave,
      activatedBonusIds,
      protectedAnchorKeys: new Set(),
      areaBonusesActivatedInAction,
    };

    // Clear the two spheres themselves first
    cellA.piece = null;
    cellB.piece = null;
    clearedThisWave.add(keyOf(from.row, from.col));
    clearedThisWave.add(keyOf(to.row, to.col));
    wave.cleared.push(
      { row: from.row, col: from.col, pieceId: pieceB.id, kind: 'bonus' },
      { row: to.row, col: to.col, pieceId: pieceA.id, kind: 'bonus' },
    );

    const affected: CellCoord[] = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (!state.cells[r][c].active) continue;
        affected.push({ row: r, col: c });
      }
    }
    wave.explosions.push({
      row: to.row,
      col: to.col,
      bonus: 'sphere',
      radius: Math.max(state.rows, state.cols),
      affected,
    });

    const dummyQueue: Array<{ row: number; col: number; bonus: BonusKind; targetColor?: PieceColor }> = [];
    for (const pt of affected) {
      // allowChainBonus = false guarantees atomic single-layer sweep!
      hitCellOnce(ctx, pt, false, dummyQueue);
    }

    const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
    wave.gravityMoves = gravityMoves;
    wave.collectedCapsules = collectedCapsules;
    finalizeWaveSnapshot(wave, state);
    waves.push(wave);

    const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
    return { valid: true, consumedMove: true, swapped: [from, to], waves, spawnedSphere, state };
  }

  // Case 2: Sphere + Normal piece -> clears all pieces of that color
  if ((isSphere(pieceA) && isNormal(pieceB)) || (isSphere(pieceB) && isNormal(pieceA))) {
    state.movesLeft -= 1;
    state.hadValidMove = true;

    const sphereCell = isSphere(cellA.piece) ? from : to;
    const spherePiece = state.cells[sphereCell.row][sphereCell.col].piece!;
    const targetColor = isNormal(pieceA) ? pieceA.color : (pieceB as { color: PieceColor }).color;

    const wave = createEmptyWave(state);

    const ctx: WaveEffectContext = {
      state,
      wave,
      damagedThisWave: new Set(),
      clearedThisWave: new Set([keyOf(sphereCell.row, sphereCell.col)]),
      activatedBonusIds: new Set([spherePiece.id]),
      protectedAnchorKeys: new Set(),
      areaBonusesActivatedInAction,
    };

    state.cells[sphereCell.row][sphereCell.col].piece = null;
    wave.cleared.push({ row: sphereCell.row, col: sphereCell.col, pieceId: spherePiece.id, kind: 'bonus' });

    const queue = [{ row: sphereCell.row, col: sphereCell.col, bonus: 'sphere' as BonusKind, targetColor }];
    drainBonusQueue(ctx, queue);

    const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
    wave.gravityMoves = gravityMoves;
    wave.collectedCapsules = collectedCapsules;
    finalizeWaveSnapshot(wave, state);
    waves.push(wave);

    const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
    return { valid: true, consumedMove: true, swapped: [from, to], waves, spawnedSphere, state };
  }

  // Case 3: Sphere + Area Bonus -> activates area bonus AND triggers sphere on most abundant color (deterministic rule)
  if ((isSphere(pieceA) && isAreaBonus(pieceB)) || (isSphere(pieceB) && isAreaBonus(pieceA))) {
    state.movesLeft -= 1;
    state.hadValidMove = true;

    const sphereCoord = isSphere(cellA.piece) ? from : to;
    const bonusCoord = isAreaBonus(cellA.piece) ? from : to;
    const sphereP = state.cells[sphereCoord.row][sphereCoord.col].piece!;
    const areaP = state.cells[bonusCoord.row][bonusCoord.col].piece as { id: number; kind: 'bonus'; bonus: AreaBonusKind };

    const targetColor = getMostAbundantColor(state);

    const wave = createEmptyWave(state);

    const ctx: WaveEffectContext = {
      state,
      wave,
      damagedThisWave: new Set(),
      clearedThisWave: new Set([keyOf(sphereCoord.row, sphereCoord.col), keyOf(bonusCoord.row, bonusCoord.col)]),
      activatedBonusIds: new Set([sphereP.id, areaP.id]),
      protectedAnchorKeys: new Set(),
      areaBonusesActivatedInAction,
    };

    state.cells[sphereCoord.row][sphereCoord.col].piece = null;
    state.cells[bonusCoord.row][bonusCoord.col].piece = null;
    wave.cleared.push(
      { row: sphereCoord.row, col: sphereCoord.col, pieceId: sphereP.id, kind: 'bonus' },
      { row: bonusCoord.row, col: bonusCoord.col, pieceId: areaP.id, kind: 'bonus' },
    );

    const queue: Array<{ row: number; col: number; bonus: BonusKind; targetColor?: PieceColor }> = [
      { row: bonusCoord.row, col: bonusCoord.col, bonus: areaP.bonus },
      { row: sphereCoord.row, col: sphereCoord.col, bonus: 'sphere', targetColor },
    ];
    drainBonusQueue(ctx, queue);

    const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
    wave.gravityMoves = gravityMoves;
    wave.collectedCapsules = collectedCapsules;
    finalizeWaveSnapshot(wave, state);
    waves.push(wave);

    const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
    return { valid: true, consumedMove: true, swapped: [from, to], waves, spawnedSphere, state };
  }

  // Case 4: Area Bonus + Area Bonus -> both activate once each with deduplicated effects
  if (isAreaBonus(pieceA) && isAreaBonus(pieceB)) {
    state.movesLeft -= 1;
    state.hadValidMove = true;

    const wave = createEmptyWave(state);

    const pAtFrom = cellA.piece as { id: number; kind: 'bonus'; bonus: AreaBonusKind };
    const pAtTo = cellB.piece as { id: number; kind: 'bonus'; bonus: AreaBonusKind };

    const ctx: WaveEffectContext = {
      state,
      wave,
      damagedThisWave: new Set(),
      clearedThisWave: new Set([keyOf(from.row, from.col), keyOf(to.row, to.col)]),
      activatedBonusIds: new Set([pAtFrom.id, pAtTo.id]),
      protectedAnchorKeys: new Set(),
      areaBonusesActivatedInAction,
    };

    cellA.piece = null;
    cellB.piece = null;
    wave.cleared.push(
      { row: from.row, col: from.col, pieceId: pAtFrom.id, kind: 'bonus' },
      { row: to.row, col: to.col, pieceId: pAtTo.id, kind: 'bonus' },
    );

    const queue: Array<{ row: number; col: number; bonus: BonusKind }> = [
      { row: to.row, col: to.col, bonus: pAtTo.bonus },
      { row: from.row, col: from.col, bonus: pAtFrom.bonus },
    ];
    drainBonusQueue(ctx, queue);

    const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
    wave.gravityMoves = gravityMoves;
    wave.collectedCapsules = collectedCapsules;
    finalizeWaveSnapshot(wave, state);
    waves.push(wave);

    const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
    return { valid: true, consumedMove: true, swapped: [from, to], waves, spawnedSphere, state };
  }

  // Case 5: Area Bonus + Normal Piece -> activates bonus at its new position without needing a match
  if ((isAreaBonus(pieceA) && isNormal(pieceB)) || (isAreaBonus(pieceB) && isNormal(pieceA))) {
    state.movesLeft -= 1;
    state.hadValidMove = true;

    const bonusCoord = isAreaBonus(cellA.piece) ? from : to;
    const bonusP = state.cells[bonusCoord.row][bonusCoord.col].piece as {
      id: number;
      kind: 'bonus';
      bonus: AreaBonusKind;
    };

    const wave = createEmptyWave(state);

    const ctx: WaveEffectContext = {
      state,
      wave,
      damagedThisWave: new Set(),
      clearedThisWave: new Set([keyOf(bonusCoord.row, bonusCoord.col)]),
      activatedBonusIds: new Set([bonusP.id]),
      protectedAnchorKeys: new Set(),
      areaBonusesActivatedInAction,
    };

    state.cells[bonusCoord.row][bonusCoord.col].piece = null;
    wave.cleared.push({ row: bonusCoord.row, col: bonusCoord.col, pieceId: bonusP.id, kind: 'bonus' });

    drainBonusQueue(ctx, [{ row: bonusCoord.row, col: bonusCoord.col, bonus: bonusP.bonus }]);

    const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
    wave.gravityMoves = gravityMoves;
    wave.collectedCapsules = collectedCapsules;
    finalizeWaveSnapshot(wave, state);
    waves.push(wave);

    const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
    return { valid: true, consumedMove: true, swapped: [from, to], waves, spawnedSphere, state };
  }

  // Case 6: Standard swap -> must form at least one >=3 match involving at least one of the moved cells
  if (!hasMatchInvolvingCells(state, from, to)) {
    return {
      valid: false,
      reason: 'Aucun alignement formé.',
      consumedMove: false,
      swapped: [from, to],
      waves: [],
      state: prevState,
    };
  }

  state.movesLeft -= 1;
  state.hadValidMove = true;

  const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction, [from, to]);
  return { valid: true, consumedMove: true, swapped: [from, to], waves, spawnedSphere, state };
}

/**
 * Activates a single area bonus or multicolor sphere on tap (costs 1 move).
 */
export function activateBonusAt(prevState: BoardState, coord: CellCoord): MoveResult {
  if (prevState.status !== 'playing') {
    return { valid: false, reason: 'La partie est terminée.', consumedMove: false, waves: [], state: prevState };
  }
  if (!inBounds(prevState, coord.row, coord.col)) {
    return { valid: false, reason: 'Case invalide.', consumedMove: false, waves: [], state: prevState };
  }

  const state = cloneBoardState(prevState);
  const cell = state.cells[coord.row][coord.col];
  if (cell.crateLayers > 0 || cell.rope || !cell.piece || cell.piece.kind !== 'bonus') {
    return { valid: false, reason: 'Aucun bonus activable ici.', consumedMove: false, waves: [], state: prevState };
  }

  const bonusP = cell.piece;
  state.movesLeft -= 1;
  state.hadValidMove = true;

  const waves: ResolutionWave[] = [];
  const areaBonusesActivatedInAction = { count: 0 };

  const wave = createEmptyWave(state);

  const ctx: WaveEffectContext = {
    state,
    wave,
    damagedThisWave: new Set(),
    clearedThisWave: new Set([keyOf(coord.row, coord.col)]),
    activatedBonusIds: new Set([bonusP.id]),
    protectedAnchorKeys: new Set(),
    areaBonusesActivatedInAction,
  };

  cell.piece = null;
  wave.cleared.push({ row: coord.row, col: coord.col, pieceId: bonusP.id, kind: 'bonus' });

  const targetColor = bonusP.bonus === 'sphere' ? getMostAbundantColor(state) : undefined;
  drainBonusQueue(ctx, [{ row: coord.row, col: coord.col, bonus: bonusP.bonus, targetColor }]);

  const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
  wave.gravityMoves = gravityMoves;
  wave.collectedCapsules = collectedCapsules;
  finalizeWaveSnapshot(wave, state);
  waves.push(wave);

  const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
  return { valid: true, consumedMove: true, waves, spawnedSphere, state };
}

/**
 * Rescue Tool 1: Petite pelle (Shovel)
 * Removes 1 obstacle layer (crate or rope) OR removes 1 normal piece OR activates 1 bonus.
 * Never destroys a seed capsule and does NOT consume a move.
 */
export function isValidShovelTarget(state: BoardState, coord: CellCoord): boolean {
  if (!inBounds(state, coord.row, coord.col)) return false;
  const cell = state.cells[coord.row][coord.col];
  if (cell.crateLayers > 0) return true;
  if (cell.rope) return true;
  if (!cell.piece) return false;
  return cell.piece.kind !== 'capsule';
}

export function applyShovelTool(prevState: BoardState, coord: CellCoord): MoveResult {
  if (prevState.status !== 'playing') {
    return { valid: false, reason: 'La partie est terminée.', consumedMove: false, waves: [], state: prevState };
  }
  if (!isValidShovelTarget(prevState, coord)) {
    return { valid: false, reason: 'Cible invalide pour la petite pelle.', consumedMove: false, waves: [], state: prevState };
  }

  const state = cloneBoardState(prevState);
  const waves: ResolutionWave[] = [];
  const areaBonusesActivatedInAction = { count: 0 };

  const wave = createEmptyWave(state);

  const ctx: WaveEffectContext = {
    state,
    wave,
    damagedThisWave: new Set(),
    clearedThisWave: new Set(),
    activatedBonusIds: new Set(),
    protectedAnchorKeys: new Set(),
    areaBonusesActivatedInAction,
  };

  const queue: Array<{ row: number; col: number; bonus: BonusKind; targetColor?: PieceColor }> = [];
  hitCellOnce(ctx, coord, true, queue);
  drainBonusQueue(ctx, queue);

  const { gravityMoves, collectedCapsules } = applyGravityAndRefill(state);
  wave.gravityMoves = gravityMoves;
  wave.collectedCapsules = collectedCapsules;
  finalizeWaveSnapshot(wave, state);
  waves.push(wave);

  const { spawnedSphere } = finishResolutionLoop(state, waves, areaBonusesActivatedInAction);
  return { valid: true, consumedMove: false, waves, spawnedSphere, state };
}

/**
 * Rescue Tool 2: Brise (Breeze)
 * Shuffles admissible unroped normal pieces while preserving obstacles, capsules, goals, and moves.
 */
export function applyBreezeTool(prevState: BoardState): MoveResult {
  if (prevState.status !== 'playing') {
    return { valid: false, reason: 'La partie est terminée.', consumedMove: false, waves: [], state: prevState };
  }
  const state = cloneBoardState(prevState);
  const beforeShuffle = captureNormalPositions(state);
  const ok = shuffleBoard(state);
  if (!ok) {
    return { valid: false, reason: 'Impossible de mélanger ce plateau.', consumedMove: false, waves: [], state: prevState };
  }
  const wave = createEmptyWave(state);
  wave.shuffled = true;
  wave.shuffleMoves = computeShuffleMoves(beforeShuffle, state);
  finalizeWaveSnapshot(wave, state);
  return {
    valid: true,
    consumedMove: false,
    waves: [wave],
    state,
  };
}

/**
 * Continuation offer when out of moves (+5 moves, usable once per attempt).
 */
export function grantExtraMoves(prevState: BoardState): BoardState | null {
  if (prevState.status !== 'out_of_moves' || prevState.extraMovesUsed) {
    return null;
  }
  const state = cloneBoardState(prevState);
  state.movesLeft += EXTRA_MOVES_AMOUNT;
  state.extraMovesUsed = true;
  state.status = 'playing';
  return state;
}
