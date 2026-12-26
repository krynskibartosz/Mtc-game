export type PieceColor = 'leaf' | 'berry' | 'drop' | 'flower' | 'seed';

export const PIECE_COLOR_ORDER: readonly PieceColor[] = [
  'leaf',
  'berry',
  'drop',
  'flower',
  'seed',
] as const;

export type AreaBonusKind = 'eclat' | 'bourrasque' | 'tourbillon' | 'tempete';
export type BonusKind = AreaBonusKind | 'sphere';

export type CellPiece =
  | { id: number; kind: 'normal'; color: PieceColor }
  | { id: number; kind: 'bonus'; bonus: BonusKind }
  | { id: number; kind: 'capsule' };

export interface BoardCell {
  row: number;
  col: number;
  active: boolean;
  piece: CellPiece | null;
  crateLayers: 0 | 1 | 2;
  rope: boolean;
  isExit: boolean;
}

export type GoalType = 'collect' | 'crate' | 'rope' | 'capsule';

export interface GoalDefinition {
  id: string;
  type: GoalType;
  color?: PieceColor; // required when type === 'collect'
  target: number;
  label: string;
}

export interface GoalProgress extends GoalDefinition {
  current: number;
}

export interface BlockerPlacement {
  row: number;
  col: number;
  kind: 'crate1' | 'crate2' | 'rope' | 'capsule' | 'bonus_eclat' | 'bonus_bourrasque' | 'bonus_sphere';
  color?: PieceColor;
}

export interface LevelDefinition {
  id: number;
  title: string;
  subtitle: string;
  zoneId: ZoneId;
  rows: number;
  cols: number;
  mask?: boolean[][]; // optional irregular shape mask for future levels
  colors: PieceColor[];
  moves: number;
  seed: number;
  goals: GoalDefinition[];
  blockers: BlockerPlacement[];
  exitCols: number[];
  /** Optional explicit starting grid for tutorial levels (rows x cols of PieceColor initials: L,B,D,F,S) */
  initialLayout?: string[];
  hintText?: string;
  rewardStars: number;
  rewardCoins: number;
}

export type BoardStatus = 'playing' | 'won' | 'out_of_moves' | 'lost';

export interface BoardState {
  levelId: number;
  rows: number;
  cols: number;
  colors: PieceColor[];
  cells: BoardCell[][];
  goals: GoalProgress[];
  movesLeft: number;
  score: number;
  rainbowCharge: number;
  rainbowCapacity: number;
  nextPieceId: number;
  rngState: number;
  status: BoardStatus;
  extraMovesUsed: boolean;
  hadValidMove: boolean;
  capsulesRemainingToSpawn: number;
}

export interface CellCoord {
  row: number;
  col: number;
}

export interface GravityMove {
  pieceId: number;
  piece: CellPiece;
  from: CellCoord;
  to: CellCoord;
  isNew: boolean;
}

export interface ShuffleMove {
  pieceId: number;
  piece: CellPiece;
  from: CellCoord;
  to: CellCoord;
}

export interface BonusExplosionEvent {
  row: number;
  col: number;
  bonus: BonusKind;
  radius: number;
  targetColor?: PieceColor;
  affected: CellCoord[];
}

export interface ResolutionWave {
  matchedCells?: CellCoord[];
  cleared: Array<CellCoord & { pieceId: number; color?: PieceColor; kind: CellPiece['kind'] }>;
  damagedCrates: Array<CellCoord & { remainingLayers: 0 | 1 }>;
  cutRopes: CellCoord[];
  createdBonuses: Array<CellCoord & { bonus: BonusKind; pieceId: number }>;
  explosions: BonusExplosionEvent[];
  collectedCapsules: Array<CellCoord & { pieceId: number }>;
  gravityMoves: GravityMove[];
  shuffled: boolean;
  shuffleMoves?: ShuffleMove[];
  postWaveGoals: GoalProgress[];
  postWaveRainbowCharge: number;
  postWaveScore: number;
}

export interface MoveResult {
  valid: boolean;
  reason?: string;
  consumedMove: boolean;
  swapped?: [CellCoord, CellCoord];
  waves: ResolutionWave[];
  spawnedSphere?: CellCoord & { pieceId: number };
  state: BoardState;
}

export type ToolKind = 'shovel' | 'breeze';

/* === World, Progression, Species & Apiary Models === */

export type ZoneId = 'jardin_retrouve' | 'coin_sauvage' | 'petit_rucher';

export interface SlotVariant {
  id: string;
  name: string;
  shortDesc: string;
  palette: [string, string, string];
}

export interface GardenSlot {
  id: string;
  zoneId: ZoneId;
  name: string;
  x: number; // world coordinates (0..1600)
  y: number; // world coordinates (0..900)
  depth: number;
  hitRadius: number;
  taskId: string | null; // null for future/ambient slots
  variants?: SlotVariant[];
  futureOnly?: boolean;
  futureLabel?: string;
}

export interface DialogueLine {
  speaker: 'lina' | 'noe';
  text: string;
}

export interface TaskDefinition {
  id: string;
  zoneId: ZoneId;
  slotId: string;
  title: string;
  shortSummary: string;
  starCost: number;
  prerequisites: string[];
  unlocksSpeciesIds: string[];
  unlocksObservation?: { speciesId: string; observationId: string };
  dialogueBefore?: DialogueLine[];
  dialogueAfter: DialogueLine[];
  opensZoneId?: ZoneId;
  opensApiaryAction?: 'observe' | 'harvest';
}

export interface SpeciesObservationDef {
  id: string;
  title: string;
  behaviorText: string;
  requiredTaskId: string;
  slotId: string;
  offsetX: number;
  offsetY: number;
}

export interface SpeciesDefinition {
  id: string;
  commonName: string;
  scientificName: string;
  group: 'Plante' | 'Insecte' | 'Oiseau' | 'Mammifère' | 'Arbuste';
  nature: {
    fact: string;
    sourceUrl: string;
    sourceLabel: string;
    verifiedDate: string;
    geographicScope: string;
  };
  game: {
    zoneId: ZoneId;
    firstLocationLabel: string;
    requiredTaskId: string;
    observations: SpeciesObservationDef[];
  };
}

export interface HoneyJar {
  id: string;
  harvestKey: string;
  labelId: 'fleurs_jardin' | 'trefle_soleil' | 'premier_rucher';
  title: string;
  harvestedAt: number;
}

export interface ApiaryState {
  colonyObserved: boolean;
  harvestCompleted: boolean;
  honeyJars: HoneyJar[];
}

export interface ActiveAttempt {
  attemptId: string;
  levelId: number;
  board: BoardState;
  rewardClaimed: boolean;
  lifeDebited: boolean;
  startedAt: number;
}

export type ControlMode = 'quick' | 'tap_select';

export interface GameSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
  controlMode: ControlMode;
  autoHintsEnabled: boolean;
  hapticsEnabled: boolean;
  lowGraphicsQuality: boolean;
}

export interface GameProgress {
  version: 1;
  stars: number;
  coins: number;
  lives: number;
  maxLives: number;
  lastLifeRegenAt: number;
  tools: Record<ToolKind, number>;
  completedLevels: Record<number, { bestScore: number; completedAt: number }>;
  completedTasks: Record<string, { completedAt: number }>;
  slotVariants: Record<string, string>;
  discoveredSpecies: Record<string, { firstObservedAt: number; observationIds: string[] }>;
  apiary: ApiaryState;
  activeAttempt: ActiveAttempt | null;
  seenDialogues: Record<string, boolean>;
  settings: GameSettings;
}

export interface AssetManifestEntry {
  id: string;
  fileOrModule: string;
  role: string;
  origin: 'generated_ai_studio' | 'procedural_vector_original' | 'web_audio_synthesized';
  license: string;
  dimensions: string;
  status: 'final' | 'procedural_vector';
}
