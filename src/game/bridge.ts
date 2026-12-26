import {
  BoardState,
  BonusKind,
  CellCoord,
  GameProgress,
  GoalProgress,
  MoveResult,
  PieceColor,
  ToolKind,
} from '../core/types';

export type ActiveSceneMode = 'garden' | 'board';

export interface BoardViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PresentedHudSnapshot {
  movesLeft: number;
  goals: GoalProgress[];
  rainbowCharge: number;
  rainbowCapacity: number;
  score: number;
}

export interface BoardSelectionInfo {
  selected: CellCoord | null;
  cursor: CellCoord | null;
  selectedBonusKind: BonusKind | null;
  sphereDominantColor: PieceColor | null;
  canActivateSelectedBonus: boolean;
  previewCellCount: number;
}

export interface GameBridgeCallbacks {
  onSelectTaskPin: (taskId: string) => void;
  onSelectSpeciesObservation: (speciesId: string, observationId: string, isPendingObservation: boolean) => void;
  onRequestCustomizeSlot: (slotId: string) => void;
  onOpenApiary: () => void;
  onShowToast: (message: string) => void;
  onBoardMoveAccepted: (result: MoveResult, consumedTool?: ToolKind) => void;
  onBoardPresentationStep: (snapshot: PresentedHudSnapshot) => void;
  onBoardPresentationComplete: (result: MoveResult) => void;
  onBoardAnimationBusyChange: (busy: boolean) => void;
  onActiveToolConsumed: () => void;
  onBoardSelectionChange: (info: BoardSelectionInfo) => void;
  onBoardFirstGesture: () => void;
  onBoardLiveAnnouncement: (text: string) => void;
  onRequestPause: () => void;
}

/**
 * Explicit typed bridge between React UI and Phaser scenes.
 * Keeps React free of 60Hz animation state while decoupling authoritative saves
 * from wave-by-wave visual presentation.
 */
export class GameBridge {
  private progress: GameProgress;
  private mode: ActiveSceneMode;
  private activeTool: ToolKind | null = null;
  private renderSleeping = false;
  private inputBlocked = false;
  private boardViewportRect: BoardViewportRect | null = null;
  private lastGardenFocus: { x: number; y: number } | null = null;
  private callbacks: GameBridgeCallbacks;
  private sceneCommandListeners = new Set<(cmd: BridgeCommand) => void>();

  constructor(
    initialProgress: GameProgress,
    callbacks: GameBridgeCallbacks,
    initialMode: ActiveSceneMode = 'garden',
  ) {
    this.progress = initialProgress;
    this.callbacks = callbacks;
    this.mode = initialMode;
  }

  setCallbacks(callbacks: GameBridgeCallbacks) {
    this.callbacks = callbacks;
  }

  getCallbacks(): GameBridgeCallbacks {
    return this.callbacks;
  }

  getProgress(): GameProgress {
    return this.progress;
  }

  getMode(): ActiveSceneMode {
    return this.mode;
  }

  getLastGardenFocus(): { x: number; y: number } | null {
    return this.lastGardenFocus;
  }

  setLastGardenFocus(focus: { x: number; y: number } | null) {
    this.lastGardenFocus = focus;
  }

  getActiveTool(): ToolKind | null {
    return this.activeTool;
  }

  isRenderSleeping(): boolean {
    return this.renderSleeping;
  }

  setRenderSleeping(sleeping: boolean) {
    if (this.renderSleeping === sleeping) return;
    this.renderSleeping = sleeping;
    this.emit({ type: 'set_render_sleeping', sleeping });
  }

  isInputBlocked(): boolean {
    return this.inputBlocked;
  }

  setInputBlocked(blocked: boolean) {
    if (this.inputBlocked === blocked) return;
    this.inputBlocked = blocked;
    this.emit({ type: 'set_input_blocked', blocked });
  }

  getBoardViewportRect(): BoardViewportRect | null {
    return this.boardViewportRect;
  }

  setBoardViewportRect(rect: BoardViewportRect | null) {
    if (
      rect &&
      this.boardViewportRect &&
      Math.abs(rect.x - this.boardViewportRect.x) < 1 &&
      Math.abs(rect.y - this.boardViewportRect.y) < 1 &&
      Math.abs(rect.width - this.boardViewportRect.width) < 1 &&
      Math.abs(rect.height - this.boardViewportRect.height) < 1
    ) {
      return;
    }
    this.boardViewportRect = rect;
    this.emit({ type: 'set_board_viewport_rect', rect });
  }

  syncProgress(next: GameProgress) {
    this.progress = next;
    this.emit({ type: 'sync_progress', progress: next });
  }

  setMode(mode: ActiveSceneMode) {
    this.mode = mode;
    this.emit({ type: 'switch_mode', mode });
  }

  setActiveTool(tool: ToolKind | null) {
    this.activeTool = tool;
    this.emit({ type: 'set_tool', tool });
  }

  focusSlot(slotId: string) {
    this.emit({ type: 'focus_slot', slotId });
  }

  focusZone(zoneId: 'jardin_retrouve' | 'coin_sauvage' | 'petit_rucher') {
    this.emit({ type: 'focus_zone', zoneId });
  }

  focusSpecies(speciesId: string) {
    this.emit({ type: 'focus_species', speciesId });
  }

  adjustGardenZoom(delta: number) {
    this.emit({ type: 'garden_zoom', delta });
  }

  playTaskCelebration(taskId: string, slotId: string) {
    this.emit({ type: 'celebrate_task', taskId, slotId });
  }

  loadBoard(board: BoardState) {
    this.emit({ type: 'load_board', board });
  }

  triggerBreezeTool() {
    this.emit({ type: 'trigger_breeze' });
  }

  triggerBoardSwap(from: CellCoord, to: CellCoord) {
    this.emit({ type: 'debug_swap', from, to });
  }

  activateSelectedBonus() {
    this.emit({ type: 'activate_selected_bonus' });
  }

  clearBoardSelection() {
    this.emit({ type: 'clear_selection' });
  }

  fastForwardPresentation() {
    this.emit({ type: 'fast_forward' });
  }

  setBoardCursor(coord: CellCoord | null) {
    this.emit({ type: 'set_cursor', coord });
  }

  activateBoardCursorCell(coord: CellCoord) {
    this.emit({ type: 'activate_cursor_cell', coord });
  }

  subscribe(listener: (cmd: BridgeCommand) => void): () => void {
    this.sceneCommandListeners.add(listener);
    return () => {
      this.sceneCommandListeners.delete(listener);
    };
  }

  private emit(cmd: BridgeCommand) {
    for (const listener of this.sceneCommandListeners) {
      listener(cmd);
    }
  }
}

export type BridgeCommand =
  | { type: 'sync_progress'; progress: GameProgress }
  | { type: 'switch_mode'; mode: ActiveSceneMode }
  | { type: 'set_tool'; tool: ToolKind | null }
  | { type: 'focus_slot'; slotId: string }
  | { type: 'focus_zone'; zoneId: 'jardin_retrouve' | 'coin_sauvage' | 'petit_rucher' }
  | { type: 'focus_species'; speciesId: string }
  | { type: 'garden_zoom'; delta: number }
  | { type: 'celebrate_task'; taskId: string; slotId: string }
  | { type: 'load_board'; board: BoardState }
  | { type: 'trigger_breeze' }
  | { type: 'debug_swap'; from: CellCoord; to: CellCoord }
  | { type: 'set_render_sleeping'; sleeping: boolean }
  | { type: 'set_input_blocked'; blocked: boolean }
  | { type: 'set_board_viewport_rect'; rect: BoardViewportRect | null }
  | { type: 'activate_selected_bonus' }
  | { type: 'clear_selection' }
  | { type: 'fast_forward' }
  | { type: 'set_cursor'; coord: CellCoord | null }
  | { type: 'activate_cursor_cell'; coord: CellCoord };
