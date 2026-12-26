import { BoardState, CellCoord, GameProgress, MoveResult, ToolKind } from '../core/types';

export type ActiveSceneMode = 'garden' | 'board';

export interface GameBridgeCallbacks {
  onSelectTaskPin: (taskId: string) => void;
  onSelectSpeciesObservation: (speciesId: string, observationId: string, isPendingObservation: boolean) => void;
  onRequestCustomizeSlot: (slotId: string) => void;
  onOpenApiary: () => void;
  onShowToast: (message: string) => void;
  onBoardMoveResolved: (result: MoveResult, consumedTool?: ToolKind) => void;
  onBoardAnimationBusyChange: (busy: boolean) => void;
  onActiveToolConsumed: () => void;
}

/**
 * Explicit typed bridge between React UI and Phaser scenes.
 * Avoids 60Hz React renders while keeping a single source of truth for GameProgress.
 */
export class GameBridge {
  private progress: GameProgress;
  private mode: ActiveSceneMode;
  private activeTool: ToolKind | null = null;
  private renderSleeping = false;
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
  | { type: 'celebrate_task'; taskId: string; slotId: string }
  | { type: 'load_board'; board: BoardState }
  | { type: 'trigger_breeze' }
  | { type: 'debug_swap'; from: CellCoord; to: CellCoord }
  | { type: 'set_render_sleeping'; sleeping: boolean };
