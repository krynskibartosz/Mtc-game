import Phaser from 'phaser';
import {
  BoardState,
  BonusKind,
  CellCoord,
  CellPiece,
  GravityMove,
  MoveResult,
  PieceColor,
  ResolutionWave,
  ToolKind,
} from '../core/types';
import {
  activateBonusAt,
  applyBreezeTool,
  applyShovelTool,
  findAvailableMoves,
  getMostAbundantColor,
  isAdjacent,
  isValidShovelTarget,
  performSwap,
  previewActionAffectedCells,
} from '../core/board';
import { ensureGameTextures } from './textureGenerator';
import { BoardSelectionInfo, BridgeCommand, GameBridge } from './bridge';
import { GENERATED_IMAGES } from '../data/assetManifest';
import { sound } from './sound';
import { haptics } from './haptics';

interface BoardSceneInitData {
  bridge: GameBridge;
  board: BoardState;
}

const COLOR_HEX: Record<PieceColor, number> = {
  leaf: 0x76b843,
  berry: 0xe44a45,
  drop: 0x4ab6d6,
  flower: 0xa45de0,
  seed: 0xf4bb42,
};

const COLOR_LABEL_FR: Record<PieceColor, string> = {
  leaf: 'feuilles',
  berry: 'baies',
  drop: 'gouttes',
  flower: 'fleurs',
  seed: 'graines',
};

function sameCoord(a: CellCoord | null, b: CellCoord | null): boolean {
  return Boolean(a && b && a.row === b.row && a.col === b.col);
}

function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

function textureKeyForPiece(piece: CellPiece): string {
  if (piece.kind === 'normal') return `piece_${piece.color}`;
  if (piece.kind === 'capsule') return 'piece_capsule';
  return `bonus_${piece.bonus}`;
}

function buildMoveAnnouncement(res: MoveResult): string {
  let clearedNormal = 0;
  let crates = 0;
  let ropes = 0;
  let capsules = 0;
  let bonusesCreated = 0;
  let shuffled = false;

  for (const w of res.waves) {
    clearedNormal += w.cleared.filter((c) => c.kind === 'normal').length;
    crates += w.damagedCrates.length;
    ropes += w.cutRopes.length;
    capsules += w.collectedCapsules.length;
    bonusesCreated += w.createdBonuses.length;
    if (w.shuffled) shuffled = true;
  }

  const parts: string[] = [];
  if (shuffled && clearedNormal === 0) {
    parts.push('Plateau mélangé');
  } else {
    if (clearedNormal > 0) parts.push(`${clearedNormal} pièces retirées`);
    if (crates > 0) parts.push(`${crates} cagette${crates > 1 ? 's' : ''} touchée${crates > 1 ? 's' : ''}`);
    if (ropes > 0) parts.push(`${ropes} corde${ropes > 1 ? 's' : ''} coupée${ropes > 1 ? 's' : ''}`);
    if (capsules > 0) parts.push(`${capsules} capsule${capsules > 1 ? 's' : ''} récoltée${capsules > 1 ? 's' : ''}`);
    if (bonusesCreated > 0) parts.push(`${bonusesCreated} bonus créé${bonusesCreated > 1 ? 's' : ''}`);
  }

  if (res.spawnedSphere) {
    parts.push('Sphère multicolore apparue');
  }

  const remainingGoals = res.state.goals
    .map((g) => {
      const rem = Math.max(0, g.target - g.current);
      return rem > 0 ? `${g.label} ${rem} restant${rem > 1 ? 's' : ''}` : `${g.label} terminé`;
    })
    .join(', ');

  if (remainingGoals) parts.push(remainingGoals);
  parts.push(`${res.state.movesLeft} coup${res.state.movesLeft > 1 ? 's' : ''} restant${res.state.movesLeft > 1 ? 's' : ''}`);
  return parts.join('. ');
}

/**
 * Match-3 Board Scene with true causal wave rendering:
 * - Piece sprites indexed by stable pieceId (no destructive full-board flash per move)
 * - Exact intermediate piece identities rendered from GravityMove.piece
 * - Monotonic sequenceToken cancelling stale animations on pause/reset/switch
 * - Strict touch/pointer/drag/cancel state machine & separate selection vs cursor rings
 * - Shared real layout calculation from HUD ResizeObserver viewport rect
 */
export class BoardScene extends Phaser.Scene {
  private bridge!: GameBridge;
  private boardState!: BoardState;
  private unsubscribeBridge: (() => void) | null = null;

  // Layout geometry
  private tileSize = 54;
  private originX = 0;
  private originY = 0;

  // Layered Phaser objects
  private bgImage: Phaser.GameObjects.Image | null = null;
  private bgLayer!: Phaser.GameObjects.Graphics;
  private frameLayer!: Phaser.GameObjects.Graphics;
  private tileLayer!: Phaser.GameObjects.Graphics;
  private pieceLayer!: Phaser.GameObjects.Container;
  private pieceMaskGfx!: Phaser.GameObjects.Graphics;
  private pieceMask!: Phaser.Display.Masks.GeometryMask;
  private overlayLayer!: Phaser.GameObjects.Graphics;
  private previewLayer!: Phaser.GameObjects.Graphics;
  private hintLayer!: Phaser.GameObjects.Graphics;
  private fxLayer!: Phaser.GameObjects.Container;

  // Stable visual maps (indexed by pieceId or cellKey)
  private pieceSprites = new Map<number, Phaser.GameObjects.Image>();
  private crateSprites = new Map<string, Phaser.GameObjects.Image>();
  private ropeSprites = new Map<string, Phaser.GameObjects.Image>();

  // Selection, cursor & pointer state machine
  private selectedCell: CellCoord | null = null;
  private cursorCell: CellCoord | null = null;
  private hoverCell: CellCoord | null = null;
  private activePointerId: number | null = null;
  private pressCell: CellCoord | null = null;
  private pressX = 0;
  private pressY = 0;
  private gestureConsumed = false;
  private pressedSprite: Phaser.GameObjects.Image | null = null;

  // Causal sequence & cancellation state
  private isBusy = false;
  private sequenceToken = 0;
  private pendingMoveResult: MoveResult | null = null;
  private activeTimers: Phaser.Time.TimerEvent[] = [];

  // Tactile juice state (live bonus pulse & decaying camera trauma)
  private elapsed = 0;
  private cameraTrauma = 0;

  // Idle legal-move hint state
  private hintTimer: Phaser.Time.TimerEvent | null = null;
  private hintTween: Phaser.Tweens.Tween | null = null;
  private hintedCells: CellCoord[] = [];
  private hintPulse = { value: 0 };

  constructor() {
    super('BoardScene');
  }

  init(data: BoardSceneInitData) {
    this.bridge = data.bridge;
    this.boardState = data.board;
    this.selectedCell = null;
    this.cursorCell = null;
    this.hoverCell = null;
    this.activePointerId = null;
    this.pressCell = null;
    this.gestureConsumed = false;
    this.pressedSprite = null;
    this.isBusy = false;
    this.pendingMoveResult = null;
    this.sequenceToken += 1;
  }

  preload() {
    if (!this.textures.exists('match3_bg')) {
      this.load.image('match3_bg', GENERATED_IMAGES.match3Backdrop);
    }
  }

  create() {
    ensureGameTextures(this);

    if (this.textures.exists('match3_bg')) {
      this.bgImage = this.add.image(0, 0, 'match3_bg').setOrigin(0.5, 0.5).setDepth(-2);
    }
    this.bgLayer = this.add.graphics().setDepth(0);
    this.frameLayer = this.add.graphics().setDepth(5);
    this.tileLayer = this.add.graphics().setDepth(10);
    this.pieceLayer = this.add.container(0, 0).setDepth(20);
    this.previewLayer = this.add.graphics().setDepth(25);
    this.hintLayer = this.add.graphics().setDepth(28);
    this.overlayLayer = this.add.graphics().setDepth(32);
    this.fxLayer = this.add.container(0, 0).setDepth(40);

    // Mask keeps falling pieces cleanly inside the inner wooden frame
    this.pieceMaskGfx = this.make.graphics({ x: 0, y: 0 }, false);
    this.pieceMask = this.pieceMaskGfx.createGeometryMask();
    this.pieceLayer.setMask(this.pieceMask);

    this.computeLayout(this.scale.width, this.scale.height);
    this.drawBackdropAndFrame();
    this.rebuildVisualBoard();
    this.emitSelectionState();

    // Pointer input handlers (strict single-gesture contract)
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerCancel, this);
    this.input.on('gameout', this.handlePointerCancel, this);
    this.input.on('pointercancel', this.handlePointerCancel, this);

    this.scale.on('resize', this.handleResize, this);

    this.unsubscribeBridge = this.bridge.subscribe((cmd) => this.handleBridgeCommand(cmd));
    this.scheduleIdleHint();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cancelActiveSequence();
      this.clearHint();
      if (this.unsubscribeBridge) {
        this.unsubscribeBridge();
        this.unsubscribeBridge = null;
      }
      this.scale.off('resize', this.handleResize, this);
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.off('pointermove', this.handlePointerMove, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.off('pointerupoutside', this.handlePointerCancel, this);
      this.input.off('gameout', this.handlePointerCancel, this);
      this.input.off('pointercancel', this.handlePointerCancel, this);
      this.pieceLayer.clearMask(true);
      this.pieceMaskGfx.destroy();
      this.bgImage = null;
    });
  }

  private get settings() {
    return this.bridge.getProgress().settings;
  }

  private get reducedMotion(): boolean {
    return this.settings.reducedMotion;
  }

  private get lowGraphics(): boolean {
    return this.settings.lowGraphicsQuality;
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    // Decaying camera micro-shake on heavy bonus detonations
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.8);
      if (this.cameraTrauma > 0.01 && !this.reducedMotion) {
        const mag = this.cameraTrauma * this.cameraTrauma * 6.5;
        const ox = (Math.random() * 2 - 1) * mag;
        const oy = (Math.random() * 2 - 1) * mag;
        this.cameras.main.setScroll(ox, oy);
      } else {
        this.cameraTrauma = 0;
        this.cameras.main.setScroll(0, 0);
      }
    }

    // Subtle idle breathing shimmer on live bonus pieces so power-ups pop effortlessly
    if (!this.isBusy && !this.reducedMotion && !this.lowGraphics && this.boardState) {
      for (let r = 0; r < this.boardState.rows; r++) {
        for (let c = 0; c < this.boardState.cols; c++) {
          const piece = this.boardState.cells[r][c].piece;
          if (!piece || piece.kind !== 'bonus') continue;
          const sp = this.pieceSprites.get(piece.id);
          if (!sp || sp === this.pressedSprite) continue;
          const base = this.spriteScaleFor(piece);
          const pulse = 1 + Math.sin(this.elapsed * 3.8 + piece.id * 0.7) * 0.042;
          sp.setScale(base * pulse);
          if (piece.bonus === 'sphere') {
            sp.setAngle(Math.sin(this.elapsed * 2.2 + piece.id) * 7);
          }
        }
      }
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    if (!this.sys.isActive()) return;
    if (this.isBusy && this.pendingMoveResult) {
      this.fastForwardToStable();
    }
    this.computeLayout(gameSize.width, gameSize.height);
    this.drawBackdropAndFrame();
    this.repositionAllSprites();
    this.drawOverlays();
  }

  private handleBridgeCommand(cmd: BridgeCommand) {
    if (!this.sys.isActive()) return;

    if (cmd.type === 'load_board') {
      this.cancelActiveSequence();
      this.clearHint();
      this.boardState = cmd.board;
      this.selectedCell = null;
      this.cursorCell = null;
      this.hoverCell = null;
      this.isBusy = false;
      this.bridge.getCallbacks().onBoardAnimationBusyChange(false);
      this.computeLayout(this.scale.width, this.scale.height);
      this.drawBackdropAndFrame();
      this.rebuildVisualBoard();
      this.emitSelectionState();
      this.scheduleIdleHint();
    } else if (cmd.type === 'set_board_viewport_rect') {
      if (this.isBusy && this.pendingMoveResult) {
        // Defer full reposition only slightly or just recompute geometry if not mid-swap
        return;
      }
      this.computeLayout(this.scale.width, this.scale.height);
      this.drawBackdropAndFrame();
      this.repositionAllSprites();
      this.drawOverlays();
    } else if (cmd.type === 'set_tool') {
      this.clearHint();
      this.selectedCell = null;
      this.hoverCell = null;
      this.emitSelectionState();
      this.drawOverlays();
      if (!cmd.tool) this.scheduleIdleHint();
    } else if (cmd.type === 'set_input_blocked') {
      if (cmd.blocked) {
        this.handlePointerCancel();
        this.clearHint();
      } else {
        this.scheduleIdleHint();
      }
    } else if (cmd.type === 'trigger_breeze') {
      this.executeBreeze();
    } else if (cmd.type === 'debug_swap') {
      if (!this.isBusy) {
        this.trySwap(cmd.from, cmd.to);
      }
    } else if (cmd.type === 'activate_selected_bonus') {
      if (!this.isBusy && this.selectedCell) {
        this.tryActivateBonus(this.selectedCell);
      }
    } else if (cmd.type === 'clear_selection') {
      this.selectedCell = null;
      this.emitSelectionState();
      this.drawOverlays();
      this.scheduleIdleHint();
    } else if (cmd.type === 'fast_forward') {
      this.fastForwardToStable();
    } else if (cmd.type === 'set_cursor') {
      this.clearHint();
      this.cursorCell = cmd.coord;
      this.emitSelectionState();
      this.drawOverlays();
    } else if (cmd.type === 'activate_cursor_cell') {
      this.handleKeyboardActivateCell(cmd.coord);
    } else if (cmd.type === 'sync_progress') {
      this.drawBackdropAndFrame();
      if (!cmd.progress.settings.autoHintsEnabled) {
        this.clearHint();
      } else if (!this.isBusy && !this.hintTimer && this.hintedCells.length === 0) {
        this.scheduleIdleHint();
      }
    }
  }

  /**
   * Computes exact board geometry inside the real measured HUD viewport rect
   * (no forced minimum height that overflows short landscape!).
   */
  private computeLayout(viewW: number, viewH: number) {
    const cols = this.boardState.cols;
    const rows = this.boardState.rows;
    const hasExits = this.boardState.cells[rows - 1]?.some((c) => c.isExit) ?? false;

    const measuredRect = this.bridge.getBoardViewportRect();
    let rectX: number;
    let rectY: number;
    let rectW: number;
    let rectH: number;

    if (measuredRect && measuredRect.width > 48 && measuredRect.height > 48) {
      rectX = measuredRect.x;
      rectY = measuredRect.y;
      rectW = measuredRect.width;
      rectH = measuredRect.height;
    } else {
      const isShortLandscape = viewH < 500 && viewW > viewH;
      if (isShortLandscape) {
        rectX = 186;
        rectY = 10;
        rectW = Math.max(160, viewW - 332);
        rectH = Math.max(160, viewH - 20);
      } else {
        rectX = 12;
        rectY = 132;
        rectW = Math.max(160, viewW - 24);
        rectH = Math.max(160, viewH - 238);
      }
    }

    const frameOuterPad = 12; // 8px frame + 4px breathing room per side
    const exitSpace = hasExits ? 22 : 0;
    const availW = Math.max(80, rectW - frameOuterPad * 2);
    const availH = Math.max(80, rectH - frameOuterPad * 2 - exitSpace);

    const maxTile = Math.min(viewW, viewH) >= 720 ? 64 : 60;
    this.tileSize = Math.max(24, Math.min(maxTile, Math.floor(Math.min(availW / cols, availH / rows))));

    const boardW = this.tileSize * cols;
    const boardH = this.tileSize * rows;

    this.originX = Math.round(rectX + (rectW - boardW) / 2);
    this.originY = Math.round(rectY + (rectH - (boardH + exitSpace)) / 2);

    // Update clipping mask to the inner board rectangle
    this.pieceMaskGfx.clear();
    this.pieceMaskGfx.fillStyle(0xffffff, 1);
    this.pieceMaskGfx.fillRoundedRect(this.originX - 2, this.originY - 2, boardW + 4, boardH + 4, 8);
  }

  private cellToPixel(row: number, col: number): { x: number; y: number } {
    return {
      x: this.originX + col * this.tileSize + this.tileSize / 2,
      y: this.originY + row * this.tileSize + this.tileSize / 2,
    };
  }

  private pixelToCell(px: number, py: number): CellCoord | null {
    const col = Math.floor((px - this.originX) / this.tileSize);
    const row = Math.floor((py - this.originY) / this.tileSize);
    if (row < 0 || row >= this.boardState.rows || col < 0 || col >= this.boardState.cols) {
      return null;
    }
    if (!this.boardState.cells[row][col].active) return null;
    return { row, col };
  }

  private spriteScaleFor(piece: CellPiece): number {
    if (piece.kind === 'bonus') return (this.tileSize * 0.9) / 128;
    if (piece.kind === 'capsule') return (this.tileSize * 0.88) / 128;
    return (this.tileSize * 0.84) / 128;
  }

  private crateScale(): number {
    return (this.tileSize * 0.9) / 128;
  }

  private ropeScale(): number {
    return (this.tileSize * 0.94) / 128;
  }

  private drawBackdropAndFrame() {
    const w = this.scale.width;
    const h = this.scale.height;
    const boardW = this.boardState.cols * this.tileSize;
    const boardH = this.boardState.rows * this.tileSize;
    const pad = 8;

    this.bgLayer.clear();

    if (this.bgImage && this.textures.exists('match3_bg')) {
      const frame = this.textures.get('match3_bg').getSourceImage() as HTMLImageElement | undefined;
      const srcW = frame?.width || 1024;
      const srcH = frame?.height || 1024;
      const scale = Math.max(w / srcW, h / srcH);
      this.bgImage.setVisible(true);
      this.bgImage.setDisplaySize(Math.ceil(srcW * scale) + 2, Math.ceil(srcH * scale) + 2);
      this.bgImage.setPosition(w / 2, h / 2);
      this.bgImage.setAlpha(this.lowGraphics ? 0.82 : 1);

      // Soft botanical readability veil (using fillStyle which respects alpha in Phaser Canvas2D):
      // keeps the sunlit floral arch & garden framing vivid while calming contrast behind HUD & board
      this.bgLayer.fillStyle(0x162d1b, this.lowGraphics ? 0.34 : 0.2);
      this.bgLayer.fillRect(0, 0, w, h);

      // Calm translucent halo immediately behind the wooden board for crisp figure-ground separation
      const haloPadX = Math.min(44, w * 0.06);
      const haloPadY = Math.min(36, h * 0.05);
      this.bgLayer.fillStyle(0x132917, 0.26);
      this.bgLayer.fillRoundedRect(
        this.originX - pad - haloPadX * 0.4,
        this.originY - pad - haloPadY * 0.3,
        boardW + (pad + haloPadX * 0.4) * 2,
        boardH + (pad + haloPadY * 0.3) * 2,
        26,
      );
    } else {
      // Fallback calm sunlit botanical backdrop
      this.bgLayer.fillGradientStyle(0x3a6f3f, 0x3a6f3f, 0x22492b, 0x1a3a22, 1);
      this.bgLayer.fillRect(0, 0, w, h);
      this.bgLayer.fillStyle(0xcce28b, 0.14);
      this.bgLayer.fillEllipse(w * 0.5, h * 0.08, w * 0.95, h * 0.42);
    }

    this.frameLayer.clear();
    // Grounded ambient drop shadow beneath the wooden tray
    this.frameLayer.fillStyle(0x0c1e11, 0.52);
    this.frameLayer.fillRoundedRect(
      this.originX - pad - 2,
      this.originY - pad + 7,
      boardW + pad * 2 + 4,
      boardH + pad * 2 + 3,
      19,
    );

    // Sculpted beveled honey-oak wooden tray (Direction A joinery warmth)
    this.frameLayer.fillGradientStyle(0xe2a85e, 0xc9873e, 0xa26227, 0x824c1b, 1);
    this.frameLayer.fillRoundedRect(
      this.originX - pad,
      this.originY - pad,
      boardW + pad * 2,
      boardH + pad * 2,
      16,
    );
    this.frameLayer.lineStyle(2.2, 0x5c3413, 0.96);
    this.frameLayer.strokeRoundedRect(
      this.originX - pad,
      this.originY - pad,
      boardW + pad * 2,
      boardH + pad * 2,
      16,
    );

    // Sunlit inner rim bevel along the oak frame
    this.frameLayer.lineStyle(1.6, 0xfae1ab, 0.65);
    this.frameLayer.strokeRoundedRect(
      this.originX - pad + 2.5,
      this.originY - pad + 2.5,
      boardW + pad * 2 - 5,
      boardH + pad * 2 - 5,
      13.5,
    );

    // 4 antique brass corner joinery rivets
    const fx0 = this.originX - pad + 6;
    const fy0 = this.originY - pad + 6;
    const fx1 = this.originX + boardW + pad - 6;
    const fy1 = this.originY + boardH + pad - 6;
    for (const [rx, ry] of [[fx0, fy0], [fx1, fy0], [fx0, fy1], [fx1, fy1]]) {
      this.frameLayer.fillStyle(0x613913, 0.85);
      this.frameLayer.fillCircle(rx, ry + 0.8, 3.3);
      this.frameLayer.fillStyle(0xefc059, 1);
      this.frameLayer.fillCircle(rx, ry, 2.7);
      this.frameLayer.fillStyle(0xfff5cb, 0.85);
      this.frameLayer.fillCircle(rx - 0.8, ry - 0.8, 1);
    }

    // Subtle botanical moss & wildflower corner sprigs (Direction B BIODEX signature)
    if (!this.lowGraphics) {
      // Top-left moss & tiny daisy sprig
      this.frameLayer.fillStyle(0x529038, 0.92);
      this.frameLayer.fillEllipse(this.originX - pad + 14, this.originY - pad + 1, 14, 5);
      this.frameLayer.fillStyle(0x7ebb48, 0.95);
      this.frameLayer.fillEllipse(this.originX - pad + 22, this.originY - pad + 2, 9, 4);
      this.frameLayer.fillStyle(0xfffcf0, 0.96);
      this.frameLayer.fillCircle(this.originX - pad + 10, this.originY - pad - 1, 3.2);
      this.frameLayer.fillStyle(0xf4bb42, 1);
      this.frameLayer.fillCircle(this.originX - pad + 10, this.originY - pad - 1, 1.5);

      // Bottom-right moss & lavender bud sprig
      this.frameLayer.fillStyle(0x4b8734, 0.92);
      this.frameLayer.fillEllipse(this.originX + boardW + pad - 15, this.originY + boardH + pad - 1, 15, 5);
      this.frameLayer.fillStyle(0x78b544, 0.95);
      this.frameLayer.fillEllipse(this.originX + boardW + pad - 24, this.originY + boardH + pad - 2, 9, 3.8);
      this.frameLayer.fillStyle(0xb97cf0, 0.95);
      this.frameLayer.fillCircle(this.originX + boardW + pad - 11, this.originY + boardH + pad + 1, 3);
    }

    // Inner recessed wood shadow lip
    this.frameLayer.fillStyle(0x5a3414, 1);
    this.frameLayer.fillRoundedRect(this.originX - 2.5, this.originY - 2.5, boardW + 5, boardH + 5, 10);

    // Warm sand-linen alternating tiles (#F7F0DE / #EBE2C8) with delicate recessed seat seams
    this.tileLayer.clear();
    for (let r = 0; r < this.boardState.rows; r++) {
      for (let c = 0; c < this.boardState.cols; c++) {
        const cell = this.boardState.cells[r][c];
        const x = this.originX + c * this.tileSize;
        const y = this.originY + r * this.tileSize;

        if (!cell.active) {
          // Clearly distinct recessed inactive cutout
          this.tileLayer.fillStyle(0x234628, 0.9);
          this.tileLayer.fillRect(x, y, this.tileSize, this.tileSize);
          continue;
        }

        const isLight = (r + c) % 2 === 0;
        this.tileLayer.fillStyle(isLight ? 0xf7f0de : 0xebe2c8, 1);
        this.tileLayer.fillRect(x, y, this.tileSize, this.tileSize);

        // Subtle sunlit inner cell inset (Direction B woven linen tactility)
        this.tileLayer.lineStyle(1, isLight ? 0xffffff : 0xf5ecd6, 0.36);
        this.tileLayer.strokeRect(x + 1, y + 1, this.tileSize - 2, this.tileSize - 2);

        // Capsule exit chevron cleanly below bottom frame
        if (cell.isExit) {
          const cx = x + this.tileSize / 2;
          const cy = this.originY + boardH + pad + 11;
          this.tileLayer.fillStyle(0x523112, 0.78);
          this.tileLayer.fillCircle(cx, cy, 10);
          this.tileLayer.fillStyle(0xf8cf55, 1);
          this.tileLayer.fillTriangle(cx - 6, cy - 3, cx + 6, cy - 3, cx, cy + 5);
        }
      }
    }
  }

  private clearAllSprites() {
    for (const sp of this.pieceSprites.values()) sp.destroy();
    this.pieceSprites.clear();
    for (const sp of this.crateSprites.values()) sp.destroy();
    this.crateSprites.clear();
    for (const sp of this.ropeSprites.values()) sp.destroy();
    this.ropeSprites.clear();
  }

  private rebuildVisualBoard() {
    this.clearAllSprites();

    for (let r = 0; r < this.boardState.rows; r++) {
      for (let c = 0; c < this.boardState.cols; c++) {
        const cell = this.boardState.cells[r][c];
        if (!cell.active) continue;
        const pos = this.cellToPixel(r, c);
        const k = cellKey(r, c);

        if (cell.crateLayers > 0) {
          const crateImg = this.add
            .image(pos.x, pos.y, cell.crateLayers === 2 ? 'crate_2' : 'crate_1')
            .setScale(this.crateScale())
            .setDepth(22);
          this.pieceLayer.add(crateImg);
          this.crateSprites.set(k, crateImg);
          continue;
        }

        if (cell.piece) {
          const img = this.add
            .image(pos.x, pos.y, textureKeyForPiece(cell.piece))
            .setScale(this.spriteScaleFor(cell.piece))
            .setDepth(20);
          this.pieceLayer.add(img);
          this.pieceSprites.set(cell.piece.id, img);
        }

        if (cell.rope) {
          const ropeImg = this.add
            .image(pos.x, pos.y, 'rope_overlay')
            .setScale(this.ropeScale())
            .setDepth(24);
          this.pieceLayer.add(ropeImg);
          this.ropeSprites.set(k, ropeImg);
        }
      }
    }

    this.pieceLayer.sort('depth');
    this.drawOverlays();
  }

  private repositionAllSprites() {
    for (let r = 0; r < this.boardState.rows; r++) {
      for (let c = 0; c < this.boardState.cols; c++) {
        const cell = this.boardState.cells[r][c];
        if (!cell.active) continue;
        const pos = this.cellToPixel(r, c);
        const k = cellKey(r, c);

        const crate = this.crateSprites.get(k);
        if (crate) {
          crate.setPosition(pos.x, pos.y).setScale(this.crateScale());
        }

        if (cell.piece) {
          const sp = this.pieceSprites.get(cell.piece.id);
          if (sp) {
            sp.setPosition(pos.x, pos.y).setScale(this.spriteScaleFor(cell.piece));
          }
        }

        const rope = this.ropeSprites.get(k);
        if (rope) {
          rope.setPosition(pos.x, pos.y).setScale(this.ropeScale());
        }
      }
    }
  }

  /**
   * Final strict 1:1 visual reconciliation against authoritative BoardState.
   * Ensures zero phantom pieces, zero missing pieces, and exact crate/rope parity.
   */
  private reconcileSpritesWithBoardState() {
    const validPieceIds = new Set<number>();
    const validCrates = new Set<string>();
    const validRopes = new Set<string>();

    for (let r = 0; r < this.boardState.rows; r++) {
      for (let c = 0; c < this.boardState.cols; c++) {
        const cell = this.boardState.cells[r][c];
        if (!cell.active) continue;
        const pos = this.cellToPixel(r, c);
        const k = cellKey(r, c);

        if (cell.crateLayers > 0) {
          validCrates.add(k);
          const expectedKey = cell.crateLayers === 2 ? 'crate_2' : 'crate_1';
          let crateImg = this.crateSprites.get(k);
          if (!crateImg) {
            crateImg = this.add.image(pos.x, pos.y, expectedKey).setScale(this.crateScale()).setDepth(22);
            this.pieceLayer.add(crateImg);
            this.crateSprites.set(k, crateImg);
          } else {
            if (crateImg.texture.key !== expectedKey) crateImg.setTexture(expectedKey);
            crateImg.setPosition(pos.x, pos.y).setScale(this.crateScale()).setAlpha(1);
          }
        }

        if (cell.piece) {
          validPieceIds.add(cell.piece.id);
          const expectedKey = textureKeyForPiece(cell.piece);
          const expectedScale = this.spriteScaleFor(cell.piece);
          let sp = this.pieceSprites.get(cell.piece.id);
          if (!sp) {
            sp = this.add.image(pos.x, pos.y, expectedKey).setScale(expectedScale).setDepth(20);
            this.pieceLayer.add(sp);
            this.pieceSprites.set(cell.piece.id, sp);
          } else {
            if (sp.texture.key !== expectedKey) sp.setTexture(expectedKey);
            sp.setPosition(pos.x, pos.y).setScale(expectedScale).setAlpha(1).setAngle(0);
          }
        }

        if (cell.rope) {
          validRopes.add(k);
          let ropeImg = this.ropeSprites.get(k);
          if (!ropeImg) {
            ropeImg = this.add.image(pos.x, pos.y, 'rope_overlay').setScale(this.ropeScale()).setDepth(24);
            this.pieceLayer.add(ropeImg);
            this.ropeSprites.set(k, ropeImg);
          } else {
            ropeImg.setPosition(pos.x, pos.y).setScale(this.ropeScale()).setAlpha(1);
          }
        }
      }
    }

    for (const [id, sp] of this.pieceSprites.entries()) {
      if (!validPieceIds.has(id)) {
        sp.destroy();
        this.pieceSprites.delete(id);
      }
    }
    for (const [k, sp] of this.crateSprites.entries()) {
      if (!validCrates.has(k)) {
        sp.destroy();
        this.crateSprites.delete(k);
      }
    }
    for (const [k, sp] of this.ropeSprites.entries()) {
      if (!validRopes.has(k)) {
        sp.destroy();
        this.ropeSprites.delete(k);
      }
    }

    this.pieceLayer.sort('depth');
    this.drawOverlays();
  }

  private computeSelectionInfo(): { info: BoardSelectionInfo; previewCells: CellCoord[] } {
    const activeTool = this.bridge.getActiveTool();
    let previewCells: CellCoord[] = [];
    let selectedBonusKind: BonusKind | null = null;
    let sphereDominantColor: PieceColor | null = null;
    let canActivateSelectedBonus = false;

    if (activeTool === 'shovel') {
      const target = this.hoverCell ?? this.cursorCell;
      if (target && isValidShovelTarget(this.boardState, target)) {
        previewCells = previewActionAffectedCells(this.boardState, { type: 'shovel', coord: target }).cells;
      }
    } else if (this.selectedCell) {
      const cell = this.boardState.cells[this.selectedCell.row]?.[this.selectedCell.col];
      if (cell && cell.crateLayers === 0 && !cell.rope && cell.piece?.kind === 'bonus') {
        selectedBonusKind = cell.piece.bonus;
        canActivateSelectedBonus = true;
        const preview = previewActionAffectedCells(this.boardState, { type: 'bonus', coord: this.selectedCell });
        previewCells = preview.cells;
        if (cell.piece.bonus === 'sphere') {
          sphereDominantColor = preview.targetColor ?? getMostAbundantColor(this.boardState);
        }
      }
    }

    return {
      previewCells,
      info: {
        selected: this.selectedCell,
        cursor: this.cursorCell,
        selectedBonusKind,
        sphereDominantColor,
        canActivateSelectedBonus,
        previewCellCount: previewCells.length,
      },
    };
  }

  private emitSelectionState() {
    const { info } = this.computeSelectionInfo();
    this.bridge.getCallbacks().onBoardSelectionChange(info);
  }

  private drawOverlays() {
    this.overlayLayer.clear();
    this.previewLayer.clear();

    const activeTool = this.bridge.getActiveTool();
    const { previewCells } = this.computeSelectionInfo();

    // 1. Exact affected-cell preview (bonus area, sphere dominant color, or shovel target)
    if (previewCells.length > 0) {
      const isShovel = activeTool === 'shovel';
      for (const pt of previewCells) {
        const x = this.originX + pt.col * this.tileSize;
        const y = this.originY + pt.row * this.tileSize;
        this.previewLayer.fillStyle(isShovel ? 0xf59e0b : 0x3fa34d, isShovel ? 0.24 : 0.22);
        this.previewLayer.fillRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 8);
        this.previewLayer.lineStyle(2, isShovel ? 0xd97706 : 0x2f7d32, 0.72);
        this.previewLayer.strokeRoundedRect(x + 3, y + 3, this.tileSize - 6, this.tileSize - 6, 8);
      }
    }

    // 2. Shovel mode subtle target highlight on hovered/focused cell
    if (activeTool === 'shovel') {
      const target = this.hoverCell ?? this.cursorCell;
      if (target) {
        const valid = isValidShovelTarget(this.boardState, target);
        const x = this.originX + target.col * this.tileSize;
        const y = this.originY + target.row * this.tileSize;
        this.overlayLayer.lineStyle(3.5, valid ? 0x2f7d32 : 0xdc2626, 0.95);
        this.overlayLayer.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 10);
      }
    }

    // 3. Selected cell ring (emerald green frame matching reference mockup!)
    if (this.selectedCell) {
      const x = this.originX + this.selectedCell.col * this.tileSize;
      const y = this.originY + this.selectedCell.row * this.tileSize;
      this.overlayLayer.lineStyle(5, 0xffffff, 0.75);
      this.overlayLayer.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 10);
      this.overlayLayer.lineStyle(3.5, 0x2e8b36, 1);
      this.overlayLayer.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 10);
    }

    // 4. Keyboard cursor ring (distinct amber/navy focus indicator, separate from selection!)
    if (this.cursorCell) {
      const x = this.originX + this.cursorCell.col * this.tileSize;
      const y = this.originY + this.cursorCell.row * this.tileSize;
      const inset = sameCoord(this.cursorCell, this.selectedCell) ? 6 : 2;
      this.overlayLayer.lineStyle(3, 0x1e3a5f, 0.95);
      this.overlayLayer.strokeRoundedRect(
        x + inset,
        y + inset,
        this.tileSize - inset * 2,
        this.tileSize - inset * 2,
        9,
      );
    }
  }

  /* === IDLE LEGAL-MOVE HINT === */

  private clearHint() {
    if (this.hintTimer) {
      this.hintTimer.remove(false);
      this.hintTimer = null;
    }
    if (this.hintTween) {
      this.hintTween.stop();
      this.hintTween = null;
    }
    this.hintedCells = [];
    if (this.hintLayer) this.hintLayer.clear();
  }

  private scheduleIdleHint() {
    this.clearHint();
    if (!this.sys.isActive()) return;
    if (this.isBusy || this.bridge.isInputBlocked()) return;
    if (this.boardState.status !== 'playing') return;
    if (this.bridge.getActiveTool() || this.selectedCell) return;
    if (!this.settings.autoHintsEnabled) return;

    this.hintTimer = this.time.delayedCall(8000, () => {
      this.hintTimer = null;
      if (
        !this.sys.isActive() ||
        this.isBusy ||
        this.bridge.isInputBlocked() ||
        this.boardState.status !== 'playing' ||
        this.bridge.getActiveTool() ||
        this.selectedCell ||
        !this.settings.autoHintsEnabled ||
        document.hidden
      ) {
        return;
      }

      const moves = findAvailableMoves(this.boardState);
      if (moves.length === 0) return;

      // Prefer a move that involves a goal color or bonus
      const neededColors = new Set(
        this.boardState.goals
          .filter((g) => g.type === 'collect' && g.current < g.target && g.color)
          .map((g) => g.color!),
      );
      const preferred =
        moves.find((m) => {
          const pA = this.boardState.cells[m.a.row][m.a.col].piece;
          const pB = m.b ? this.boardState.cells[m.b.row][m.b.col].piece : null;
          return (
            pA?.kind === 'bonus' ||
            pB?.kind === 'bonus' ||
            (pA?.kind === 'normal' && neededColors.has(pA.color)) ||
            (pB?.kind === 'normal' && neededColors.has(pB.color))
          );
        }) ?? moves[0];

      this.hintedCells = preferred.b ? [preferred.a, preferred.b] : [preferred.a];
      this.hintPulse.value = 0.25;
      this.drawHintHighlight(0.75);

      if (!this.reducedMotion) {
        this.hintTween = this.tweens.add({
          targets: this.hintPulse,
          value: 1,
          duration: 750,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
          onUpdate: () => this.drawHintHighlight(this.hintPulse.value),
        });
      }
    });
  }

  private drawHintHighlight(intensity: number) {
    this.hintLayer.clear();
    if (this.hintedCells.length === 0) return;
    for (const pt of this.hintedCells) {
      const x = this.originX + pt.col * this.tileSize;
      const y = this.originY + pt.row * this.tileSize;
      this.hintLayer.fillStyle(0xf8cf55, 0.14 + intensity * 0.14);
      this.hintLayer.fillRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 10);
      this.hintLayer.lineStyle(3, 0xe8a317, 0.55 + intensity * 0.4);
      this.hintLayer.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 10);
    }
  }

  /* === STRICT POINTER & KEYBOARD INPUT CONTRACT === */

  private restorePressedSprite() {
    if (this.pressedSprite && this.pressCell) {
      const cell = this.boardState.cells[this.pressCell.row]?.[this.pressCell.col];
      const pos = this.cellToPixel(this.pressCell.row, this.pressCell.col);
      this.pressedSprite.setPosition(pos.x, pos.y).setDepth(20);
      if (cell?.piece) {
        this.pressedSprite.setScale(this.spriteScaleFor(cell.piece));
      }
      this.pieceLayer.sort('depth');
    }
    this.pressedSprite = null;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer) {
    if (this.isBusy || this.bridge.isInputBlocked() || this.boardState.status !== 'playing') return;
    if (this.activePointerId !== null) return; // Enforce 1 active pointer at a time

    this.clearHint();
    this.bridge.getCallbacks().onBoardFirstGesture();

    const cell = this.pixelToCell(pointer.x, pointer.y);
    if (!cell) {
      if (this.selectedCell) {
        this.selectedCell = null;
        this.emitSelectionState();
        this.drawOverlays();
      }
      this.scheduleIdleHint();
      return;
    }

    this.activePointerId = pointer.id;
    this.pressCell = cell;
    this.pressX = pointer.x;
    this.pressY = pointer.y;
    this.gestureConsumed = false;
    this.hoverCell = cell;

    // Immediate tactile lift feedback (<16ms)
    const boardCell = this.boardState.cells[cell.row][cell.col];
    if (boardCell.piece && boardCell.crateLayers === 0) {
      const sp = this.pieceSprites.get(boardCell.piece.id);
      if (sp) {
        this.pressedSprite = sp;
        sp.setScale(this.spriteScaleFor(boardCell.piece) * 1.11).setDepth(23);
        this.pieceLayer.sort('depth');
      }
    }

    if (this.bridge.getActiveTool() === 'shovel') {
      this.drawOverlays();
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer) {
    if (this.isBusy || this.bridge.isInputBlocked() || this.boardState.status !== 'playing') return;

    const hovered = this.pixelToCell(pointer.x, pointer.y);

    // Passive hover preview for shovel mode on desktop
    if (this.activePointerId === null) {
      if (this.bridge.getActiveTool() === 'shovel' && !sameCoord(hovered, this.hoverCell)) {
        this.hoverCell = hovered;
        this.drawOverlays();
      }
      return;
    }

    if (pointer.id !== this.activePointerId || this.gestureConsumed || !this.pressCell) return;

    // Shovel never drags to swap; if pointer leaves the pressed cell, cancel visual press cleanly
    if (this.bridge.getActiveTool() === 'shovel') {
      this.hoverCell = hovered;
      if (!sameCoord(hovered, this.pressCell)) {
        this.restorePressedSprite();
      }
      this.drawOverlays();
      return;
    }

    const dx = pointer.x - this.pressX;
    const dy = pointer.y - this.pressY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    const threshold = Phaser.Math.Clamp(this.tileSize * 0.28, 12, 18);

    // Rubber-band tactile drag tracking before swap threshold triggers
    if (this.pressedSprite && !this.reducedMotion) {
      const basePos = this.cellToPixel(this.pressCell.row, this.pressCell.col);
      const boardCell = this.boardState.cells[this.pressCell.row]?.[this.pressCell.col];
      if (boardCell && !boardCell.rope) {
        const maxPull = this.tileSize * 0.22;
        if (adx >= ady) {
          this.pressedSprite.setPosition(
            basePos.x + Phaser.Math.Clamp(dx * 0.48, -maxPull, maxPull),
            basePos.y,
          );
        } else {
          this.pressedSprite.setPosition(
            basePos.x,
            basePos.y + Phaser.Math.Clamp(dy * 0.48, -maxPull, maxPull),
          );
        }
      }
    }

    if (Math.max(adx, ady) < threshold) return;

    // Diagonal ambiguity buffer: wait until one axis clearly dominates
    const dominant = Math.max(adx, ady);
    const minor = Math.min(adx, ady);
    if (minor > 4 && dominant < minor * 1.35 && dominant < threshold * 1.65) {
      return;
    }

    const target: CellCoord =
      adx >= ady
        ? { row: this.pressCell.row, col: this.pressCell.col + (dx > 0 ? 1 : -1) }
        : { row: this.pressCell.row + (dy > 0 ? 1 : -1), col: this.pressCell.col };

    this.gestureConsumed = true;
    const origin = this.pressCell;
    this.restorePressedSprite();
    this.selectedCell = null;
    this.emitSelectionState();
    this.drawOverlays();

    if (
      target.row >= 0 &&
      target.row < this.boardState.rows &&
      target.col >= 0 &&
      target.col < this.boardState.cols &&
      this.boardState.cells[target.row][target.col].active
    ) {
      this.trySwap(origin, target);
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer) {
    if (this.activePointerId === null || pointer.id !== this.activePointerId) return;

    const origin = this.pressCell;
    const consumed = this.gestureConsumed;
    this.restorePressedSprite();
    this.activePointerId = null;
    this.pressCell = null;
    this.gestureConsumed = false;

    if (consumed || !origin || this.isBusy || this.bridge.isInputBlocked() || this.boardState.status !== 'playing') {
      return;
    }

    // Release outside the original cell cancels cleanly (never silently fires a tap on origin)
    const releaseCell = this.pixelToCell(pointer.x, pointer.y);
    if (!sameCoord(releaseCell, origin)) {
      this.hoverCell = null;
      this.drawOverlays();
      this.scheduleIdleHint();
      return;
    }

    this.processCellTap(origin);
  }

  private handlePointerCancel() {
    this.restorePressedSprite();
    this.activePointerId = null;
    this.pressCell = null;
    this.gestureConsumed = false;
    this.hoverCell = null;
    this.drawOverlays();
    this.scheduleIdleHint();
  }

  private handleKeyboardActivateCell(coord: CellCoord) {
    if (this.isBusy || this.bridge.isInputBlocked() || this.boardState.status !== 'playing') return;
    this.clearHint();
    this.bridge.getCallbacks().onBoardFirstGesture();
    this.cursorCell = coord;
    this.processCellTap(coord);
  }

  private processCellTap(coord: CellCoord) {
    const activeTool = this.bridge.getActiveTool();
    if (activeTool === 'shovel') {
      this.tryShovelAt(coord);
      return;
    }

    const clickedCell = this.boardState.cells[coord.row]?.[coord.col];
    if (!clickedCell || !clickedCell.active) return;

    const controlMode = this.settings.controlMode;

    // Case A: A cell is already selected
    if (this.selectedCell) {
      if (sameCoord(this.selectedCell, coord)) {
        // Re-tapping selected cell:
        // In quick mode, an unroped area bonus activates; sphere waits for explicit Activer button or neighbor swap.
        if (
          controlMode === 'quick' &&
          clickedCell.crateLayers === 0 &&
          !clickedCell.rope &&
          clickedCell.piece?.kind === 'bonus' &&
          clickedCell.piece.bonus !== 'sphere'
        ) {
          this.tryActivateBonus(coord);
          return;
        }
        this.selectedCell = null;
        this.emitSelectionState();
        this.drawOverlays();
        this.scheduleIdleHint();
        return;
      }

      if (isAdjacent(this.selectedCell, coord)) {
        const from = this.selectedCell;
        this.selectedCell = null;
        this.emitSelectionState();
        this.drawOverlays();
        this.trySwap(from, coord);
        return;
      }
    }

    // Case B: Fresh tap on a cell (not adjacent to existing selection)
    if (clickedCell.crateLayers > 0 || clickedCell.rope || !clickedCell.piece) {
      sound.invalid();
      haptics.invalid();
      this.bridge
        .getCallbacks()
        .onShowToast(
          clickedCell.crateLayers > 0
            ? 'Aligne des pièces à côté pour briser la cagette.'
            : 'Aligne cette pièce pour couper la corde.',
        );
      this.selectedCell = null;
      this.emitSelectionState();
      this.drawOverlays();
      this.scheduleIdleHint();
      return;
    }

    // Quick mode: direct tap on an area bonus activates it; Sphère selects first so dominant color is explicit!
    if (
      controlMode === 'quick' &&
      clickedCell.piece.kind === 'bonus' &&
      clickedCell.piece.bonus !== 'sphere'
    ) {
      this.tryActivateBonus(coord);
      return;
    }

    // Select cell (normal piece, sphere in quick mode, or any piece/bonus in tap_select mode)
    sound.click();
    haptics.tap();
    this.selectedCell = coord;
    this.emitSelectionState();
    this.drawOverlays();
  }

  /* === ENGINE ACTIONS === */

  private trySwap(from: CellCoord, to: CellCoord) {
    const res = performSwap(this.boardState, from, to);
    if (!res.valid) {
      sound.invalid();
      haptics.invalid();
      this.animateInvalidSwap(from, to);
      this.scheduleIdleHint();
      return;
    }

    sound.swap();
    haptics.tap();
    this.beginCommittedSequence(res);
  }

  private tryActivateBonus(coord: CellCoord) {
    const res = activateBonusAt(this.boardState, coord);
    if (!res.valid) {
      sound.invalid();
      haptics.invalid();
      return;
    }
    this.selectedCell = null;
    this.emitSelectionState();
    this.drawOverlays();
    sound.bonus();
    haptics.bonus();
    this.beginCommittedSequence(res);
  }

  private tryShovelAt(coord: CellCoord) {
    if (this.bridge.getProgress().tools.shovel <= 0) {
      this.bridge.getCallbacks().onShowToast('Plus de petites pelles disponibles.');
      this.bridge.setActiveTool(null);
      return;
    }
    const cell = this.boardState.cells[coord.row]?.[coord.col];
    if (cell?.piece?.kind === 'capsule') {
      sound.invalid();
      haptics.invalid();
      this.bridge.getCallbacks().onShowToast('La petite pelle protège les capsules de graines.');
      return;
    }
    const res = applyShovelTool(this.boardState, coord);
    if (!res.valid) {
      sound.invalid();
      haptics.invalid();
      this.bridge.getCallbacks().onShowToast(res.reason ?? 'Cible invalide.');
      return;
    }

    sound.crateBreak();
    haptics.match();
    this.bridge.getCallbacks().onActiveToolConsumed();
    this.hoverCell = null;
    this.beginCommittedSequence(res, 'shovel');
  }

  private executeBreeze() {
    if (this.isBusy || this.boardState.status !== 'playing') return;
    if (this.bridge.getProgress().tools.breeze <= 0) {
      this.bridge.getCallbacks().onShowToast('Plus de brises disponibles.');
      return;
    }
    const res = applyBreezeTool(this.boardState);
    if (!res.valid) {
      sound.invalid();
      haptics.invalid();
      this.bridge.getCallbacks().onShowToast(res.reason ?? 'Mélange impossible.');
      return;
    }

    sound.breeze();
    haptics.tap();
    this.selectedCell = null;
    this.emitSelectionState();
    this.drawOverlays();
    this.beginCommittedSequence(res, 'breeze');
  }

  /* === CAUSAL WAVE PLAYBACK & CANCELLATION === */

  private cancelActiveSequence() {
    this.sequenceToken += 1;
    this.pendingMoveResult = null;
    this.cameraTrauma = 0;
    this.cameras?.main?.setScroll(0, 0);
    for (const t of this.activeTimers) {
      t.remove(false);
    }
    this.activeTimers = [];
    if (this.tweens) {
      this.tweens.killAll();
    }
    this.fxLayer?.removeAll(true);
  }

  private fastForwardToStable() {
    if (!this.isBusy || !this.pendingMoveResult) return;
    const res = this.pendingMoveResult;
    this.cancelActiveSequence();

    this.boardState = res.state;
    this.reconcileSpritesWithBoardState();
    this.isBusy = false;

    const cb = this.bridge.getCallbacks();
    cb.onBoardPresentationStep({
      movesLeft: res.state.movesLeft,
      goals: res.state.goals,
      rainbowCharge: res.state.rainbowCharge,
      rainbowCapacity: res.state.rainbowCapacity,
      score: res.state.score,
    });
    cb.onBoardAnimationBusyChange(false);
    cb.onBoardPresentationComplete(res);
  }

  private waitMs(ms: number, token: number): Promise<boolean> {
    if (ms <= 0) return Promise.resolve(token === this.sequenceToken && this.sys.isActive());
    return new Promise((resolve) => {
      const timer = this.time.delayedCall(ms, () => {
        this.activeTimers = this.activeTimers.filter((t) => t !== timer);
        resolve(token === this.sequenceToken && this.sys.isActive());
      });
      this.activeTimers.push(timer);
    });
  }

  private animateInvalidSwap(from: CellCoord, to: CellCoord) {
    const pA = this.boardState.cells[from.row]?.[from.col]?.piece;
    const pB = this.boardState.cells[to.row]?.[to.col]?.piece;
    const spA = pA ? this.pieceSprites.get(pA.id) : undefined;
    const spB = pB ? this.pieceSprites.get(pB.id) : undefined;
    if (!spA || !spB) return;

    this.isBusy = true;
    const token = ++this.sequenceToken;
    const posA = this.cellToPixel(from.row, from.col);
    const posB = this.cellToPixel(to.row, to.col);
    const dur = this.reducedMotion ? 50 : 82;

    const midAX = Phaser.Math.Linear(posA.x, posB.x, 0.38);
    const midAY = Phaser.Math.Linear(posA.y, posB.y, 0.38);
    const midBX = Phaser.Math.Linear(posB.x, posA.x, 0.38);
    const midBY = Phaser.Math.Linear(posB.y, posA.y, 0.38);

    // Subtle warm coral feedback ring on invalid swap (instant non-blocking visual cue)
    if (!this.reducedMotion) {
      for (const pt of [posA, posB]) {
        const ring = this.add.circle(pt.x, pt.y, this.tileSize * 0.36, 0xed765c, 0.14);
        ring.setStrokeStyle(2.5, 0xe0553b, 0.72);
        this.fxLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 1.18,
          alpha: 0,
          duration: dur * 2.1,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      }
    }

    this.tweens.add({
      targets: spA,
      x: midAX,
      y: midAY,
      duration: dur,
      yoyo: true,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: spB,
      x: midBX,
      y: midBY,
      duration: dur,
      yoyo: true,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (token !== this.sequenceToken) return;
        spA.setPosition(posA.x, posA.y);
        spB.setPosition(posB.x, posB.y);
        this.isBusy = false;
      },
    });
  }

  /**
   * Commits authoritative state immediately, then plays causal waves smoothly.
   */
  private beginCommittedSequence(res: MoveResult, consumedTool?: ToolKind) {
    this.clearHint();
    this.selectedCell = null;
    this.emitSelectionState();
    this.drawOverlays();

    const cb = this.bridge.getCallbacks();
    // 1. Atomic immediate persistence & move-counter update (safe against reload mid-cascade!)
    cb.onBoardMoveAccepted(res, consumedTool);

    this.isBusy = true;
    this.pendingMoveResult = res;
    cb.onBoardAnimationBusyChange(true);

    const token = ++this.sequenceToken;
    void this.runCausalSequence(res, token);
  }

  private async runCausalSequence(res: MoveResult, token: number) {
    const rm = this.reducedMotion;
    let prevGoals = this.boardState.goals.map((g) => ({ ...g }));

    // Phase 0: Crisp arced swap animation
    if (res.swapped) {
      const [from, to] = res.swapped;
      const pA = this.boardState.cells[from.row]?.[from.col]?.piece;
      const pB = this.boardState.cells[to.row]?.[to.col]?.piece;
      const spA = pA ? this.pieceSprites.get(pA.id) : undefined;
      const spB = pB ? this.pieceSprites.get(pB.id) : undefined;
      const posA = this.cellToPixel(from.row, from.col);
      const posB = this.cellToPixel(to.row, to.col);
      const swapDur = rm ? 55 : 132;

      if (spA && pA) {
        const baseA = this.spriteScaleFor(pA);
        spA.setDepth(23);
        this.pieceLayer.sort('depth');
        this.tweens.add({ targets: spA, x: posB.x, y: posB.y, duration: swapDur, ease: 'Cubic.easeOut' });
        if (!rm) {
          this.tweens.add({
            targets: spA,
            scale: baseA * 1.12,
            duration: swapDur * 0.5,
            yoyo: true,
            ease: 'Sine.easeInOut',
            onComplete: () => spA.setDepth(20),
          });
        }
      }
      if (spB) {
        this.tweens.add({ targets: spB, x: posA.x, y: posA.y, duration: swapDur, ease: 'Cubic.easeOut' });
      }
      if (!(await this.waitMs(swapDur + 8, token))) return;
    }

    // Phase 1..N: Play every causal wave strictly in order
    for (let i = 0; i < res.waves.length; i++) {
      const wave = res.waves[i];
      const ok = await this.playSingleWave(wave, i, prevGoals, res.state, token);
      if (!ok) return;
      prevGoals = wave.postWaveGoals.map((g) => ({ ...g }));
    }

    // Phase Final: Floraison Multicolore Sphere Spawn
    if (res.spawnedSphere) {
      const { row, col, pieceId } = res.spawnedSphere;
      const pos = this.cellToPixel(row, col);

      // Remove whatever normal sprite currently occupies that cell visually
      for (const [existingId, sp] of this.pieceSprites.entries()) {
        if (Math.hypot(sp.x - pos.x, sp.y - pos.y) < this.tileSize * 0.35 && existingId !== pieceId) {
          sp.destroy();
          this.pieceSprites.delete(existingId);
        }
      }

      const targetScale = (this.tileSize * 0.9) / 128;
      const sphereSp = this.add
        .image(pos.x, pos.y, 'bonus_sphere')
        .setScale(rm ? targetScale : targetScale * 0.2)
        .setDepth(21);
      this.pieceLayer.add(sphereSp);
      this.pieceSprites.set(pieceId, sphereSp);
      sound.sphere();

      if (!rm) {
        this.tweens.add({
          targets: sphereSp,
          scale: targetScale,
          duration: 240,
          ease: 'Back.easeOut',
        });
        this.spawnRingEffect(pos.x, pos.y, this.tileSize * 1.45, 0xf8cf55, 300);
        this.spawnComboCallout(pos.x, pos.y - this.tileSize * 0.4, 'Sphère Floraison !', '#FFE588');
        if (!(await this.waitMs(250, token))) return;
      } else {
        if (!(await this.waitMs(60, token))) return;
      }
    }

    if (token !== this.sequenceToken || !this.sys.isActive()) return;

    // Celebratory golden shimmer before opening the Victory Modal
    if (res.state.status === 'won' && !rm) {
      await this.playVictoryFlourish(token);
      if (token !== this.sequenceToken || !this.sys.isActive()) return;
    }

    // Final authoritative sync & 1:1 sprite parity check
    this.boardState = res.state;
    this.pendingMoveResult = null;
    this.reconcileSpritesWithBoardState();
    this.isBusy = false;

    const cb = this.bridge.getCallbacks();
    cb.onBoardPresentationStep({
      movesLeft: res.state.movesLeft,
      goals: res.state.goals,
      rainbowCharge: res.state.rainbowCharge,
      rainbowCapacity: res.state.rainbowCapacity,
      score: res.state.score,
    });
    cb.onBoardLiveAnnouncement(buildMoveAnnouncement(res));
    cb.onBoardAnimationBusyChange(false);
    cb.onBoardPresentationComplete(res);

    if (res.state.status === 'playing') {
      this.scheduleIdleHint();
    }
  }

  private async playSingleWave(
    wave: ResolutionWave,
    waveIndex: number,
    prevGoals: BoardState['goals'],
    finalState: BoardState,
    token: number,
  ): Promise<boolean> {
    const rm = this.reducedMotion;
    const cb = this.bridge.getCallbacks();

    // Case A: Shuffle wave (manual Breeze or free deadlock auto-shuffle)
    if (wave.shuffled) {
      if (waveIndex > 0) {
        cb.onShowToast('Aucun coup disponible — mélange gratuit !');
      }
      sound.breeze();

      const moves = wave.shuffleMoves ?? [];
      const shuffleDur = rm ? 80 : 250;
      for (const sm of moves) {
        const sp = this.pieceSprites.get(sm.pieceId);
        const dest = this.cellToPixel(sm.to.row, sm.to.col);
        if (sp) {
          const expectedKey = textureKeyForPiece(sm.piece);
          if (sp.texture.key !== expectedKey) sp.setTexture(expectedKey);
          this.tweens.add({
            targets: sp,
            x: dest.x,
            y: dest.y,
            duration: shuffleDur,
            ease: 'Cubic.easeInOut',
          });
        }
      }
      if (!(await this.waitMs(shuffleDur + 20, token))) return false;
      cb.onBoardPresentationStep({
        movesLeft: finalState.movesLeft,
        goals: wave.postWaveGoals,
        rainbowCharge: wave.postWaveRainbowCharge,
        rainbowCapacity: finalState.rainbowCapacity,
        score: wave.postWaveScore,
      });
      return true;
    }

    // Determine which goal categories are actively advancing during this wave (for flying tokens)
    const activeColorGoals = new Set<PieceColor>(
      prevGoals
        .filter((g) => g.type === 'collect' && g.current < g.target && g.color)
        .map((g) => g.color!),
    );
    const wantsCrates = prevGoals.some((g) => g.type === 'crate' && g.current < g.target);
    const wantsRopes = prevGoals.some((g) => g.type === 'rope' && g.current < g.target);
    let spawnedGoalTokens = 0;

    // Step 1: Crisp match highlight (anticipation flash)
    if (wave.matchedCells && wave.matchedCells.length > 0 && !rm) {
      const highlightGfx = this.add.graphics();
      this.fxLayer.add(highlightGfx);
      for (const pt of wave.matchedCells) {
        const x = this.originX + pt.col * this.tileSize;
        const y = this.originY + pt.row * this.tileSize;
        highlightGfx.fillStyle(0xfffbe0, 0.42);
        highlightGfx.fillRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 8);
      }
      if (!(await this.waitMs(60, token))) {
        highlightGfx.destroy();
        return false;
      }
      highlightGfx.destroy();
    }

    // Step 2: Bonus explosions (impact hitstop, camera trauma, area flash, sphere beams)
    if (wave.explosions.length > 0) {
      const hasSphere = wave.explosions.some((e) => e.bonus === 'sphere' || Boolean(e.targetColor));
      const hasHeavy = wave.explosions.some((e) => e.radius >= 2 || e.bonus === 'tempete' || e.bonus === 'sphere');
      if (hasSphere) {
        sound.sphere();
      } else {
        sound.bonus(hasHeavy);
      }
      haptics.bonus();

      // Tactile hitstop + decaying trauma micro-shake on heavy power-ups
      if (!rm) {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + (hasHeavy ? 0.62 : 0.34));
      }

      for (const exp of wave.explosions) {
        const center = this.cellToPixel(exp.row, exp.col);
        const ringColor = exp.targetColor ? COLOR_HEX[exp.targetColor] : 0xf8cf55;
        this.spawnAreaFlash(exp.affected, ringColor, rm ? 80 : 230);
        if (!rm) {
          const radiusPx = Math.max(this.tileSize * 1.05, (exp.radius + 0.65) * this.tileSize);
          this.spawnRingEffect(center.x, center.y, radiusPx, ringColor, 260);
          if (exp.bonus === 'sphere' || exp.targetColor) {
            this.spawnSphereBeams(center.x, center.y, exp.affected, ringColor);
          }
        }
      }

      if (!rm && hasHeavy) {
        if (!(await this.waitMs(42, token))) return false;
      }
    }

    // Step 3: Pop & clear removed pieces (converging inward when forging a bonus!)
    if (wave.cleared.length > 0) {
      if (wave.explosions.length === 0) {
        sound.match(waveIndex);
        haptics.match();
      }
      const popDur = rm ? 55 : 118;
      let sumX = 0;
      let sumY = 0;

      for (const cl of wave.cleared) {
        const p = this.cellToPixel(cl.row, cl.col);
        sumX += p.x;
        sumY += p.y;

        // Check if this cleared piece should converge toward a newly forged bonus anchor
        let forgeTarget: { x: number; y: number } | null = null;
        if (!rm && wave.createdBonuses.length > 0) {
          for (const cbEvent of wave.createdBonuses) {
            const dist = Math.hypot(cbEvent.row - cl.row, cbEvent.col - cl.col);
            if (dist > 0.1 && dist <= 3.2) {
              forgeTarget = this.cellToPixel(cbEvent.row, cbEvent.col);
              break;
            }
          }
        }

        const sp = this.pieceSprites.get(cl.pieceId);
        if (sp) {
          this.pieceSprites.delete(cl.pieceId);
          if (forgeTarget) {
            this.tweens.add({
              targets: sp,
              x: forgeTarget.x,
              y: forgeTarget.y,
              scale: sp.scale * 0.45,
              alpha: 0.15,
              duration: popDur,
              ease: 'Cubic.easeIn',
              onComplete: () => sp.destroy(),
            });
          } else {
            this.tweens.add({
              targets: sp,
              scale: rm ? sp.scale * 0.65 : sp.scale * 1.28,
              alpha: 0,
              duration: popDur,
              ease: 'Back.easeIn',
              onComplete: () => sp.destroy(),
            });
          }
        }

        const colorHex = cl.color ? COLOR_HEX[cl.color] : 0xf8cf55;
        if (!rm && !this.lowGraphics) {
          this.spawnPopParticles(p.x, p.y, colorHex);
        }

        // Flying objective token toward top HUD when clearing a needed goal color
        if (!rm && cl.color && activeColorGoals.has(cl.color) && spawnedGoalTokens < 6) {
          spawnedGoalTokens += 1;
          this.spawnFlyingGoalToken(p.x, p.y, `piece_${cl.color}`, colorHex, spawnedGoalTokens * 28);
        }
      }

      // Escalating botanical combo callout for cascades & big clears
      if (!rm && (waveIndex >= 1 || wave.cleared.length >= 6 || wave.explosions.length > 0)) {
        const cx = sumX / wave.cleared.length;
        const cy = sumY / wave.cleared.length;
        const label =
          waveIndex >= 3
            ? `Floraison ×${waveIndex + 1} !`
            : waveIndex === 2
              ? 'Éclatant !'
              : waveIndex === 1
                ? 'Superbe !'
                : wave.cleared.length >= 7 || wave.explosions.length > 0
                  ? 'Magnifique !'
                  : 'Joli !';
        const tint = waveIndex >= 2 ? '#FFE680' : '#FFFDF2';
        this.spawnComboCallout(cx, cy - this.tileSize * 0.25, label, tint);
      }
    }

    // Step 4: Damage crates (wood splinters) & cut ropes (snapping strands)
    if (wave.damagedCrates.length > 0) {
      sound.crateBreak();
    }
    if (wave.cutRopes.length > 0) {
      sound.ropeCut();
    }
    for (const cr of wave.damagedCrates) {
      const k = cellKey(cr.row, cr.col);
      const sp = this.crateSprites.get(k);
      const pos = this.cellToPixel(cr.row, cr.col);
      if (!rm && !this.lowGraphics) {
        this.spawnWoodSplinters(pos.x, pos.y);
      }
      if (cr.remainingLayers === 1 && sp) {
        sp.setTexture('crate_1');
        if (!rm) {
          this.tweens.add({
            targets: sp,
            x: pos.x + 4,
            scale: this.crateScale() * 1.1,
            duration: 55,
            yoyo: true,
            repeat: 1,
            onComplete: () => sp.setPosition(pos.x, pos.y),
          });
        }
      } else if (cr.remainingLayers === 0 && sp) {
        this.crateSprites.delete(k);
        this.tweens.add({
          targets: sp,
          scale: this.crateScale() * 0.3,
          alpha: 0,
          angle: 14,
          duration: rm ? 55 : 130,
          ease: 'Quad.easeIn',
          onComplete: () => sp.destroy(),
        });
        if (!rm && wantsCrates && spawnedGoalTokens < 6) {
          spawnedGoalTokens += 1;
          this.spawnFlyingGoalToken(pos.x, pos.y, 'crate_1', 0xc98c44, spawnedGoalTokens * 25);
        }
      }
    }

    for (const rp of wave.cutRopes) {
      const k = cellKey(rp.row, rp.col);
      const sp = this.ropeSprites.get(k);
      const pos = this.cellToPixel(rp.row, rp.col);
      if (sp) {
        this.ropeSprites.delete(k);
        this.tweens.add({
          targets: sp,
          scale: this.ropeScale() * 1.24,
          alpha: 0,
          duration: rm ? 55 : 120,
          ease: 'Quad.easeOut',
          onComplete: () => sp.destroy(),
        });
      }
      if (!rm && !this.lowGraphics) {
        this.spawnPopParticles(pos.x, pos.y, 0xd8a657);
      }
      if (!rm && wantsRopes && spawnedGoalTokens < 6) {
        spawnedGoalTokens += 1;
        this.spawnFlyingGoalToken(pos.x, pos.y, 'rope_overlay', 0xd8a657, spawnedGoalTokens * 25);
      }
    }

    // Step 5: Spawn newly created bonuses with warm forge bloom
    for (const cbEvent of wave.createdBonuses) {
      const pos = this.cellToPixel(cbEvent.row, cbEvent.col);
      const bonusPiece: CellPiece = { id: cbEvent.pieceId, kind: 'bonus', bonus: cbEvent.bonus };
      const targetScale = this.spriteScaleFor(bonusPiece);
      const sp = this.add
        .image(pos.x, pos.y, textureKeyForPiece(bonusPiece))
        .setScale(rm ? targetScale : targetScale * 0.22)
        .setDepth(21);
      this.pieceLayer.add(sp);
      this.pieceSprites.set(cbEvent.pieceId, sp);

      if (!rm) {
        this.spawnRingEffect(pos.x, pos.y, this.tileSize * 0.95, 0xf8cf55, 220);
        this.tweens.add({
          targets: sp,
          scale: targetScale,
          duration: 185,
          ease: 'Back.easeOut',
        });
      }
    }

    if (
      wave.cleared.length > 0 ||
      wave.damagedCrates.length > 0 ||
      wave.cutRopes.length > 0 ||
      wave.createdBonuses.length > 0
    ) {
      if (!(await this.waitMs(rm ? 60 : 128, token))) return false;
    }

    // Step 6: Column-staggered Gravity & Refill with damped landing squash-and-stretch!
    const gravityPasses = this.splitGravityPasses(wave.gravityMoves);
    const capsuleQueue = [...wave.collectedCapsules];

    for (let passIdx = 0; passIdx < gravityPasses.length; passIdx++) {
      const passMoves = gravityPasses[passIdx];
      let maxTotalMs = 0;
      let playedLandSound = false;

      for (const gm of passMoves) {
        let sp = this.pieceSprites.get(gm.pieceId);
        const fromPx = this.cellToPixel(gm.from.row, gm.from.col);
        const toPx = this.cellToPixel(gm.to.row, gm.to.col);
        const baseScale = this.spriteScaleFor(gm.piece);

        if (!sp) {
          sp = this.add
            .image(fromPx.x, fromPx.y, textureKeyForPiece(gm.piece))
            .setScale(baseScale)
            .setDepth(20);
          this.pieceLayer.add(sp);
          this.pieceSprites.set(gm.pieceId, sp);
        }

        const rowDist = Math.max(1, Math.hypot(gm.to.row - gm.from.row, gm.to.col - gm.from.col));
        const dur = rm ? 55 : Math.round(Phaser.Math.Clamp(98 + rowDist * 28, 118, 235));
        const stagger = rm ? 0 : Math.min(64, gm.to.col * 10);
        maxTotalMs = Math.max(maxTotalMs, dur + stagger);

        const spriteRef = sp;
        this.tweens.add({
          targets: spriteRef,
          x: toPx.x,
          y: toPx.y,
          delay: stagger,
          duration: dur,
          ease: rm ? 'Linear' : 'Cubic.easeIn',
          onComplete: () => {
            if (rm || !spriteRef.active) return;
            if (!playedLandSound) {
              playedLandSound = true;
              sound.land();
            }
            // Damped squash-and-stretch settle
            spriteRef.setScale(baseScale * 1.13, baseScale * 0.87);
            this.tweens.add({
              targets: spriteRef,
              scaleX: baseScale,
              scaleY: baseScale,
              duration: 105,
              ease: 'Back.easeOut',
            });
          },
        });
      }

      if (maxTotalMs > 0) {
        if (!(await this.waitMs(maxTotalMs + (rm ? 8 : 34), token))) return false;
      }

      // Collect any capsules that reached the exit row during this settle pass
      if (capsuleQueue.length > 0 && passIdx === 0) {
        const exiting = capsuleQueue.splice(0, capsuleQueue.length);
        sound.discover();
        for (const cap of exiting) {
          const sp = this.pieceSprites.get(cap.pieceId);
          if (sp) {
            const capX = sp.x;
            const capY = sp.y;
            this.pieceSprites.delete(cap.pieceId);
            if (!rm) {
              this.spawnRingEffect(capX, capY, this.tileSize * 0.9, 0xf4bb42, 240);
              this.spawnFlyingGoalToken(capX, capY, 'piece_capsule', 0xf4bb42, 0);
            }
            this.tweens.add({
              targets: sp,
              y: sp.y + this.tileSize * 0.9,
              alpha: 0,
              duration: rm ? 60 : 155,
              ease: 'Quad.easeIn',
              onComplete: () => sp.destroy(),
            });
          }
        }
        if (!(await this.waitMs(rm ? 60 : 150, token))) return false;
      }
    }

    // Handle any remaining capsule exits (e.g. if capsule was already at exit with no gravity move)
    if (capsuleQueue.length > 0) {
      sound.discover();
      for (const cap of capsuleQueue) {
        const sp = this.pieceSprites.get(cap.pieceId);
        if (sp) {
          const capX = sp.x;
          const capY = sp.y;
          this.pieceSprites.delete(cap.pieceId);
          if (!rm) {
            this.spawnRingEffect(capX, capY, this.tileSize * 0.9, 0xf4bb42, 240);
            this.spawnFlyingGoalToken(capX, capY, 'piece_capsule', 0xf4bb42, 0);
          }
          this.tweens.add({
            targets: sp,
            y: sp.y + this.tileSize * 0.9,
            alpha: 0,
            duration: rm ? 60 : 150,
            ease: 'Quad.easeIn',
            onComplete: () => sp.destroy(),
          });
        }
      }
      if (!(await this.waitMs(rm ? 60 : 140, token))) return false;
    }

    // Step 7: Emit wave HUD progression snapshot (goals + Floraison gauge track each wave!)
    cb.onBoardPresentationStep({
      movesLeft: finalState.movesLeft,
      goals: wave.postWaveGoals,
      rainbowCharge: wave.postWaveRainbowCharge,
      rainbowCapacity: finalState.rainbowCapacity,
      score: wave.postWaveScore,
    });

    return await this.waitMs(rm ? 16 : 44, token);
  }

  /**
   * Splits gravity moves into sequential passes only when a pieceId moves more than once
   * inside the same wave (e.g. after a capsule exits at bottom and opens a cell above).
   */
  private splitGravityPasses(moves: GravityMove[]): GravityMove[][] {
    if (moves.length === 0) return [];
    const passes: GravityMove[][] = [];
    let currentPass: GravityMove[] = [];
    let seenIds = new Set<number>();

    for (const m of moves) {
      if (seenIds.has(m.pieceId)) {
        passes.push(currentPass);
        currentPass = [];
        seenIds = new Set<number>();
      }
      currentPass.push(m);
      seenIds.add(m.pieceId);
    }
    if (currentPass.length > 0) passes.push(currentPass);
    return passes;
  }

  /* === HIGH-CRAFT BOTANICAL VFX & GAME FEEL === */

  private spawnPopParticles(x: number, y: number, color: number) {
    const count = 6;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = this.tileSize * (0.36 + Math.random() * 0.28);
      const isHighlight = i % 2 === 0;
      const dot = this.add.circle(x, y, isHighlight ? 4.4 : 3.2, isHighlight ? color : 0xfff8dc, 0.92);
      this.fxLayer.add(dot);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 6,
        scale: 0.15,
        alpha: 0,
        duration: 240,
        ease: 'Cubic.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnWoodSplinters(x: number, y: number) {
    const tints = [0xd49a52, 0xa86b2d, 0xf2cfa0, 0x7b4b1e];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
      const dist = this.tileSize * (0.38 + Math.random() * 0.34);
      const chip = this.add
        .rectangle(x, y, 7, 3.5, tints[i % tints.length], 0.95)
        .setRotation(Math.random() * Math.PI);
      this.fxLayer.add(chip);
      this.tweens.add({
        targets: chip,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist + 14,
        angle: chip.angle + (i % 2 === 0 ? 150 : -150),
        alpha: 0,
        duration: 290,
        ease: 'Quad.easeOut',
        onComplete: () => chip.destroy(),
      });
    }
  }

  private spawnSphereBeams(fromX: number, fromY: number, targets: CellCoord[], color: number) {
    const g = this.add.graphics();
    this.fxLayer.add(g);
    g.lineStyle(3.5, 0xfff9d6, 0.88);
    const maxBeams = Math.min(targets.length, 16);
    for (let i = 0; i < maxBeams; i++) {
      const pt = this.cellToPixel(targets[i].row, targets[i].col);
      g.lineStyle(5, color, 0.45);
      g.lineBetween(fromX, fromY, pt.x, pt.y);
      g.lineStyle(2.2, 0xfffce8, 0.92);
      g.lineBetween(fromX, fromY, pt.x, pt.y);
    }
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private spawnFlyingGoalToken(
    startX: number,
    startY: number,
    textureKey: string,
    glowColor: number,
    delayMs: number,
  ) {
    const targetX = this.originX + (this.boardState.cols * this.tileSize) * 0.52 + (Math.random() - 0.5) * 44;
    const targetY = Math.max(30, this.originY - 34);
    const ctrlX = (startX + targetX) * 0.5 + (startX < targetX ? -46 : 46);
    const ctrlY = Math.min(startY, targetY) - 48;

    const halo = this.add.circle(startX, startY, this.tileSize * 0.24, glowColor, 0.42);
    const icon = this.textures.exists(textureKey)
      ? this.add.image(startX, startY, textureKey).setScale((this.tileSize * 0.48) / 128)
      : this.add.circle(startX, startY, 7, glowColor, 1);

    this.fxLayer.add([halo, icon]);
    const progress = { t: 0 };

    this.tweens.add({
      targets: progress,
      t: 1,
      delay: delayMs,
      duration: 380,
      ease: 'Cubic.easeInOut',
      onUpdate: () => {
        const t = progress.t;
        const inv = 1 - t;
        const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * targetX;
        const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * targetY;
        halo.setPosition(x, y).setAlpha(0.42 * (1 - t * 0.5));
        icon.setPosition(x, y);
      },
      onComplete: () => {
        halo.destroy();
        icon.destroy();
        sound.goalTick();
        if (!this.lowGraphics) {
          this.spawnRingEffect(targetX, targetY, 18, glowColor, 160);
        }
      },
    });
  }

  private spawnComboCallout(x: number, y: number, label: string, colorHex: string) {
    const clampedX = Phaser.Math.Clamp(x, this.originX + 64, this.originX + this.boardState.cols * this.tileSize - 64);
    const clampedY = Phaser.Math.Clamp(y, this.originY + 26, this.originY + this.boardState.rows * this.tileSize - 26);

    const text = this.add
      .text(clampedX, clampedY, label, {
        fontFamily: 'Fraunces, Georgia, serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: colorHex,
        stroke: '#244A2C',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setScale(0.45);
    this.fxLayer.add(text);

    this.tweens.add({
      targets: text,
      scale: 1.05,
      y: clampedY - 18,
      duration: 210,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: text,
          y: clampedY - 46,
          alpha: 0,
          duration: 380,
          ease: 'Cubic.easeIn',
          onComplete: () => text.destroy(),
        });
      },
    });
  }

  private async playVictoryFlourish(token: number) {
    const cx = this.originX + (this.boardState.cols * this.tileSize) / 2;
    const cy = this.originY + (this.boardState.rows * this.tileSize) / 2;
    this.spawnRingEffect(cx, cy, Math.max(this.boardState.cols, this.boardState.rows) * this.tileSize * 0.65, 0xf8cf55, 380);
    this.spawnComboCallout(cx, cy, 'Objectifs réussis !', '#FFE98A');

    if (!this.lowGraphics) {
      const palette = [0xfff5c0, 0xf8cf55, 0x87ba48, 0xf29cb8, 0x6cd0e8];
      for (let i = 0; i < 16; i++) {
        const px = this.originX + Math.random() * this.boardState.cols * this.tileSize;
        const py = this.originY + (0.3 + Math.random() * 0.6) * this.boardState.rows * this.tileSize;
        const petal = this.add.circle(px, py, 4.5 + (i % 3), palette[i % palette.length], 0.92);
        this.fxLayer.add(petal);
        this.tweens.add({
          targets: petal,
          x: px + (Math.random() - 0.5) * 60,
          y: py - 70 - Math.random() * 50,
          alpha: 0,
          scale: 0.3,
          duration: 420,
          delay: i * 16,
          ease: 'Cubic.easeOut',
          onComplete: () => petal.destroy(),
        });
      }
    }
    await this.waitMs(370, token);
  }

  private spawnAreaFlash(cells: CellCoord[], color: number, duration: number) {
    const g = this.add.graphics();
    this.fxLayer.add(g);
    g.fillStyle(color, 0.36);
    for (const pt of cells) {
      const x = this.originX + pt.col * this.tileSize;
      const y = this.originY + pt.row * this.tileSize;
      g.fillRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 8);
    }
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private spawnRingEffect(x: number, y: number, targetRadius: number, color: number, duration: number) {
    const ring = this.add.circle(x, y, this.tileSize * 0.25, color, 0.16);
    ring.setStrokeStyle(4, color, 0.92);
    this.fxLayer.add(ring);
    this.tweens.add({
      targets: ring,
      scale: targetRadius / (this.tileSize * 0.25),
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }
}

export { COLOR_LABEL_FR };
