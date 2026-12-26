import Phaser from 'phaser';
import { GameBridge } from './bridge';
import { ensureGameTextures } from './textureGenerator';
import { GENERATED_IMAGES } from '../data/assetManifest';
import {
  activateBonusAt,
  applyBreezeTool,
  applyShovelTool,
  isAdjacent,
  isValidShovelTarget,
  performSwap,
} from '../core/board';
import { BoardCell, BoardState, CellCoord, MoveResult, ResolutionWave, ToolKind } from '../core/types';
import { sound } from './sound';

export class BoardScene extends Phaser.Scene {
  private bridge!: GameBridge;
  private boardState!: BoardState;
  private isAnimating = false;
  private selectedCell: CellCoord | null = null;
  private cursorCell: CellCoord = { row: 3, col: 3 };
  private pointerDownCell: CellCoord | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;

  private bgImage!: Phaser.GameObjects.Image;
  private boardContainer!: Phaser.GameObjects.Container;
  private frameGraphics!: Phaser.GameObjects.Graphics;
  private selectionGraphics!: Phaser.GameObjects.Graphics;
  private pieceLayer!: Phaser.GameObjects.Container;
  private overlayLayer!: Phaser.GameObjects.Container;
  private fxLayer!: Phaser.GameObjects.Container;

  private tileSize = 64;
  private boardOriginX = 0;
  private boardOriginY = 0;
  private cellSprites = new Map<string, Phaser.GameObjects.Image>();
  private unsubscribe?: () => void;

  constructor() {
    super({ key: 'BoardScene' });
  }

  init(data: { bridge: GameBridge; board?: BoardState }) {
    this.bridge = data.bridge;
    if (data.board) {
      this.boardState = data.board;
    } else if (this.bridge.getProgress().activeAttempt) {
      this.boardState = this.bridge.getProgress().activeAttempt!.board;
    }
  }

  preload() {
    if (!this.textures.exists('match3_bg')) {
      this.load.image('match3_bg', GENERATED_IMAGES.match3Backdrop);
    }
  }

  create() {
    ensureGameTextures(this);

    this.bgImage = this.add.image(this.scale.width / 2, this.scale.height / 2, 'match3_bg').setDepth(0);
    this.boardContainer = this.add.container(0, 0).setDepth(10);
    this.frameGraphics = this.add.graphics().setDepth(11);
    this.pieceLayer = this.add.container(0, 0).setDepth(15);
    this.overlayLayer = this.add.container(0, 0).setDepth(20);
    this.selectionGraphics = this.add.graphics().setDepth(25);
    this.fxLayer = this.add.container(0, 0).setDepth(30);

    this.computeLayout();
    this.rebuildVisualBoard();
    this.setupInputs();

    this.scale.on('resize', this.handleResize, this);

    this.unsubscribe = this.bridge.subscribe((cmd) => {
      if (!this.scene.isActive('BoardScene')) return;
      if (cmd.type === 'load_board') {
        this.boardState = cmd.board;
        this.selectedCell = null;
        this.isAnimating = false;
        this.computeLayout();
        this.rebuildVisualBoard();
      } else if (cmd.type === 'set_tool') {
        this.selectedCell = null;
        this.drawSelectionAndHints();
      } else if (cmd.type === 'trigger_breeze') {
        this.handleBreeze();
      } else if (cmd.type === 'debug_swap') {
        this.attemptSwap(cmd.from, cmd.to);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
      this.unsubscribe?.();
      window.removeEventListener('keydown', this.handleKeyDown);
    });
  }

  private handleResize() {
    this.computeLayout();
    this.rebuildVisualBoard();
  }

  private computeLayout() {
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover background image cleanly
    if (this.bgImage) {
      const tex = this.textures.get('match3_bg').getSourceImage();
      const imgW = tex ? tex.width : 1600;
      const imgH = tex ? tex.height : 900;
      const scale = Math.max(w / imgW, h / imgH);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
    }

    if (!this.boardState) return;
    const rows = this.boardState.rows;
    const cols = this.boardState.cols;

    // Reserve safe top HUD height (~142px mobile / ~132px desktop) and bottom hint + tool tray (~122px)
    const topSafe = w < 520 ? 142 : 132;
    const bottomSafe = w < 520 ? 116 : 124;
    const sidePad = w < 420 ? 14 : 32;

    const availW = Math.max(240, w - sidePad * 2);
    const availH = Math.max(240, h - topSafe - bottomSafe);

    this.tileSize = Math.floor(Math.min(availW / cols, availH / rows, 74));
    const boardW = this.tileSize * cols;
    const boardH = this.tileSize * rows;

    this.boardOriginX = Math.floor((w - boardW) / 2);
    this.boardOriginY = Math.floor(topSafe + (availH - boardH) / 2);
  }

  private cellCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: this.boardOriginX + col * this.tileSize + this.tileSize / 2,
      y: this.boardOriginY + row * this.tileSize + this.tileSize / 2,
    };
  }

  private screenToCell(px: number, py: number): CellCoord | null {
    if (!this.boardState) return null;
    const col = Math.floor((px - this.boardOriginX) / this.tileSize);
    const row = Math.floor((py - this.boardOriginY) / this.tileSize);
    if (row < 0 || row >= this.boardState.rows || col < 0 || col >= this.boardState.cols) return null;
    if (!this.boardState.cells[row][col].active) return null;
    return { row, col };
  }

  private textureForCellPiece(cell: BoardCell): string | null {
    if (cell.crateLayers === 2) return 'crate_2';
    if (cell.crateLayers === 1) return 'crate_1';
    if (!cell.piece) return null;
    if (cell.piece.kind === 'capsule') return 'piece_capsule';
    if (cell.piece.kind === 'bonus') return `bonus_${cell.piece.bonus}`;
    return `piece_${cell.piece.color}`;
  }

  private rebuildVisualBoard() {
    if (!this.boardState) return;
    this.frameGraphics.clear();
    this.pieceLayer.removeAll(true);
    this.overlayLayer.removeAll(true);
    this.cellSprites.clear();

    const { rows, cols, cells } = this.boardState;
    const boardW = cols * this.tileSize;
    const boardH = rows * this.tileSize;
    const pad = 12;

    // Outer wooden drop shadow
    this.frameGraphics.fillStyle(0x281808, 0.42);
    this.frameGraphics.fillRoundedRect(
      this.boardOriginX - pad,
      this.boardOriginY - pad + 6,
      boardW + pad * 2,
      boardH + pad * 2,
      20,
    );

    // Warm carved wooden border
    this.frameGraphics.fillStyle(0xb97b40, 1);
    this.frameGraphics.fillRoundedRect(
      this.boardOriginX - pad,
      this.boardOriginY - pad,
      boardW + pad * 2,
      boardH + pad * 2,
      18,
    );
    this.frameGraphics.lineStyle(4, 0x6b421f, 1);
    this.frameGraphics.strokeRoundedRect(
      this.boardOriginX - pad,
      this.boardOriginY - pad,
      boardW + pad * 2,
      boardH + pad * 2,
      18,
    );

    // Cream inner mat
    this.frameGraphics.fillStyle(0xf6e6c4, 1);
    this.frameGraphics.fillRoundedRect(this.boardOriginX - 4, this.boardOriginY - 4, boardW + 8, boardH + 8, 12);

    // Checkerboard cells + exit indicators
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = cells[r][c];
        if (!cell.active) continue;
        const x = this.boardOriginX + c * this.tileSize;
        const y = this.boardOriginY + r * this.tileSize;
        const light = (r + c) % 2 === 0;
        this.frameGraphics.fillStyle(light ? 0xfff5de : 0xeddab4, 1);
        this.frameGraphics.fillRoundedRect(x + 1.5, y + 1.5, this.tileSize - 3, this.tileSize - 3, 7);

        if (cell.isExit) {
          // Clear golden exit chevron on bottom row
          const cx = x + this.tileSize / 2;
          const by = y + this.tileSize - 4;
          this.frameGraphics.fillStyle(0xf4bb42, 0.95);
          this.frameGraphics.fillTriangle(cx - 10, by - 8, cx + 10, by - 8, cx, by + 4);
        }

        const texKey = this.textureForCellPiece(cell);
        if (texKey) {
          const center = this.cellCenter(r, c);
          const sprite = this.add.image(center.x, center.y, texKey);
          const scale = (this.tileSize * 0.88) / 128;
          sprite.setScale(scale);
          this.pieceLayer.add(sprite);
          this.cellSprites.set(`${r},${c}`, sprite);
        }

        if (cell.rope) {
          const center = this.cellCenter(r, c);
          const ropeImg = this.add.image(center.x, center.y, 'rope_overlay');
          ropeImg.setScale((this.tileSize * 0.94) / 128);
          this.overlayLayer.add(ropeImg);
        }
      }
    }

    this.drawSelectionAndHints();
  }

  private drawSelectionAndHints() {
    this.selectionGraphics.clear();
    if (!this.boardState) return;
    const activeTool = this.bridge.getActiveTool();

    if (activeTool === 'shovel') {
      // Highlight valid shovel targets clearly and dim invalid (capsule) targets
      for (let r = 0; r < this.boardState.rows; r++) {
        for (let c = 0; c < this.boardState.cols; c++) {
          const x = this.boardOriginX + c * this.tileSize;
          const y = this.boardOriginY + r * this.tileSize;
          if (isValidShovelTarget(this.boardState, { row: r, col: c })) {
            this.selectionGraphics.lineStyle(2.5, 0x87ba48, 0.85);
            this.selectionGraphics.strokeRoundedRect(x + 3, y + 3, this.tileSize - 6, this.tileSize - 6, 8);
          } else {
            this.selectionGraphics.fillStyle(0x2d241b, 0.28);
            this.selectionGraphics.fillRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 8);
          }
        }
      }
    }

    if (this.selectedCell) {
      const x = this.boardOriginX + this.selectedCell.col * this.tileSize;
      const y = this.boardOriginY + this.selectedCell.row * this.tileSize;
      this.selectionGraphics.lineStyle(4, 0xf4bb42, 1);
      this.selectionGraphics.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 10);
    }
  }

  private setupInputs() {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnimating || !this.boardState || this.boardState.status !== 'playing') return;
      const cell = this.screenToCell(pointer.x, pointer.y);
      if (!cell) return;
      this.pointerDownCell = cell;
      this.pointerDownPos = { x: pointer.x, y: pointer.y };
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnimating || !pointer.isDown || !this.pointerDownCell || !this.pointerDownPos) return;
      if (this.bridge.getActiveTool() === 'shovel') return;

      const dx = pointer.x - this.pointerDownPos.x;
      const dy = pointer.y - this.pointerDownPos.y;
      const threshold = Math.max(18, this.tileSize * 0.34);
      if (Math.hypot(dx, dy) >= threshold) {
        const from = this.pointerDownCell;
        let to: CellCoord;
        if (Math.abs(dx) >= Math.abs(dy)) {
          to = { row: from.row, col: from.col + (dx > 0 ? 1 : -1) };
        } else {
          to = { row: from.row + (dy > 0 ? 1 : -1), col: from.col };
        }
        this.pointerDownCell = null;
        this.pointerDownPos = null;
        this.selectedCell = null;
        this.drawSelectionAndHints();
        this.attemptSwap(from, to);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnimating || !this.pointerDownCell || !this.boardState || this.boardState.status !== 'playing') {
        this.pointerDownCell = null;
        this.pointerDownPos = null;
        return;
      }

      const cell = this.screenToCell(pointer.x, pointer.y) ?? this.pointerDownCell;
      this.pointerDownCell = null;
      this.pointerDownPos = null;

      // Active Shovel tool targeting
      if (this.bridge.getActiveTool() === 'shovel') {
        this.handleShovelAt(cell);
        return;
      }

      const boardCell = this.boardState.cells[cell.row][cell.col];

      // Tap-then-tap adjacent swap
      if (this.selectedCell) {
        if (this.selectedCell.row === cell.row && this.selectedCell.col === cell.col) {
          // Second tap on same cell: if it's a bonus, activate it; else deselect
          this.selectedCell = null;
          this.drawSelectionAndHints();
          if (boardCell.crateLayers === 0 && !boardCell.rope && boardCell.piece?.kind === 'bonus') {
            this.attemptActivateBonus(cell);
          }
          return;
        }
        if (isAdjacent(this.selectedCell, cell)) {
          const from = this.selectedCell;
          this.selectedCell = null;
          this.drawSelectionAndHints();
          this.attemptSwap(from, cell);
          return;
        }
      }

      // Single-tap on an area bonus activates it directly (classic Gardenscapes feel!)
      if (
        !this.selectedCell &&
        boardCell.crateLayers === 0 &&
        !boardCell.rope &&
        boardCell.piece?.kind === 'bonus' &&
        boardCell.piece.bonus !== 'sphere'
      ) {
        this.attemptActivateBonus(cell);
        return;
      }

      // Otherwise select cell
      sound.click();
      this.selectedCell = cell;
      this.cursorCell = cell;
      this.drawSelectionAndHints();
    });

    window.addEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.scene.isActive('BoardScene') || this.isAnimating || !this.boardState || this.boardState.status !== 'playing') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      const next = {
        row: Phaser.Math.Clamp(this.cursorCell.row + dr, 0, this.boardState.rows - 1),
        col: Phaser.Math.Clamp(this.cursorCell.col + dc, 0, this.boardState.cols - 1),
      };
      if (this.selectedCell && isAdjacent(this.selectedCell, next)) {
        const from = this.selectedCell;
        this.selectedCell = null;
        this.cursorCell = next;
        this.drawSelectionAndHints();
        this.attemptSwap(from, next);
      } else {
        this.cursorCell = next;
        this.selectedCell = next;
        this.drawSelectionAndHints();
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      const cell = this.boardState.cells[this.cursorCell.row][this.cursorCell.col];
      if (cell.piece?.kind === 'bonus' && !cell.rope && cell.crateLayers === 0) {
        e.preventDefault();
        this.attemptActivateBonus(this.cursorCell);
      }
    }
  };

  private setBusy(busy: boolean) {
    this.isAnimating = busy;
    this.bridge.getCallbacks().onBoardAnimationBusyChange(busy);
  }

  private async attemptSwap(from: CellCoord, to: CellCoord) {
    if (this.isAnimating || !this.boardState) return;
    const res = performSwap(this.boardState, from, to);
    const reduced = this.bridge.getProgress().settings.reducedMotion;
    const dur = reduced ? 10 : 165;

    if (!res.valid) {
      sound.invalid();
      // Bounce-back animation on invalid adjacent swap
      const sA = this.cellSprites.get(`${from.row},${from.col}`);
      const sB = this.cellSprites.get(`${to.row},${to.col}`);
      if (sA && sB && isAdjacent(from, to) && !reduced) {
        this.setBusy(true);
        const pA = this.cellCenter(from.row, from.col);
        const pB = this.cellCenter(to.row, to.col);
        await Promise.all([
          this.tweenPromise(sA, { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2, duration: 95, yoyo: true }),
          this.tweenPromise(sB, { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2, duration: 95, yoyo: true }),
        ]);
        this.setBusy(false);
      }
      return;
    }

    this.setBusy(true);
    sound.swap();

    // Animate swap visually first
    const sA = this.cellSprites.get(`${from.row},${from.col}`);
    const sB = this.cellSprites.get(`${to.row},${to.col}`);
    if (sA && sB && !reduced) {
      const pA = this.cellCenter(from.row, from.col);
      const pB = this.cellCenter(to.row, to.col);
      await Promise.all([
        this.tweenPromise(sA, { x: pB.x, y: pB.y, duration: dur, ease: 'Cubic.easeInOut' }),
        this.tweenPromise(sB, { x: pA.x, y: pA.y, duration: dur, ease: 'Cubic.easeInOut' }),
      ]);
    }

    await this.playResolutionSequence(res);
    this.boardState = res.state;
    this.rebuildVisualBoard();
    this.setBusy(false);
    this.bridge.getCallbacks().onBoardMoveResolved(res);
  }

  private async attemptActivateBonus(coord: CellCoord) {
    if (this.isAnimating || !this.boardState) return;
    const res = activateBonusAt(this.boardState, coord);
    if (!res.valid) return;
    this.setBusy(true);
    sound.bonus();
    await this.playResolutionSequence(res);
    this.boardState = res.state;
    this.rebuildVisualBoard();
    this.setBusy(false);
    this.bridge.getCallbacks().onBoardMoveResolved(res);
  }

  private async handleShovelAt(coord: CellCoord) {
    if (this.isAnimating || !this.boardState) return;
    if (!isValidShovelTarget(this.boardState, coord)) {
      sound.invalid();
      this.bridge.getCallbacks().onShowToast('La petite pelle ne peut pas cibler une capsule de graines.');
      return;
    }
    const res = applyShovelTool(this.boardState, coord);
    if (!res.valid) return;

    this.setBusy(true);
    sound.crateBreak();
    this.bridge.setActiveTool(null);
    this.bridge.getCallbacks().onActiveToolConsumed();

    await this.playResolutionSequence(res);
    this.boardState = res.state;
    this.rebuildVisualBoard();
    this.setBusy(false);
    this.bridge.getCallbacks().onBoardMoveResolved(res, 'shovel');
  }

  private async handleBreeze() {
    if (this.isAnimating || !this.boardState || this.boardState.status !== 'playing') return;
    const res = applyBreezeTool(this.boardState);
    if (!res.valid) return;

    this.setBusy(true);
    sound.bonus();
    this.bridge.getCallbacks().onShowToast('Une douce brise remélange le plateau !');
    await this.playShuffleEffect();
    this.boardState = res.state;
    this.rebuildVisualBoard();
    this.setBusy(false);
    this.bridge.getCallbacks().onBoardMoveResolved(res, 'breeze');
  }

  private async playResolutionSequence(res: MoveResult) {
    const reduced = this.bridge.getProgress().settings.reducedMotion;
    for (let i = 0; i < res.waves.length; i++) {
      const wave = res.waves[i];
      if (wave.shuffled) {
        this.bridge.getCallbacks().onShowToast('Aucun coup disponible — mélange automatique !');
        await this.playShuffleEffect();
        continue;
      }

      if (wave.explosions.length > 0) sound.bonus();
      else if (wave.damagedCrates.length > 0) sound.crateBreak();
      else if (wave.cleared.length > 0) sound.match(i);

      if (!reduced) {
        await this.playWaveEffects(wave);
      }
    }

    if (res.spawnedSphere && !reduced) {
      sound.discover();
      const pt = this.cellCenter(res.spawnedSphere.row, res.spawnedSphere.col);
      const ring = this.add.circle(pt.x, pt.y, 10, 0xffffff, 0.9).setStrokeStyle(4, 0xf4bb42);
      this.fxLayer.add(ring);
      await this.tweenPromise(ring, { scale: 4, alpha: 0, duration: 320, ease: 'Cubic.easeOut' });
      ring.destroy();
    }
  }

  private async playWaveEffects(wave: ResolutionWave) {
    const anims: Promise<void>[] = [];

    // Shockwaves for bonuses
    for (const exp of wave.explosions) {
      const pt = this.cellCenter(exp.row, exp.col);
      const ringRadius = Math.max(this.tileSize, (exp.radius || 2) * this.tileSize * 0.95);
      const ringColor = exp.bonus === 'sphere' ? 0xf4bb42 : exp.bonus === 'bourrasque' ? 0x5caeb4 : 0xed765c;
      const ring = this.add.circle(pt.x, pt.y, 16, ringColor, 0.25).setStrokeStyle(5, ringColor, 0.95);
      this.fxLayer.add(ring);
      anims.push(
        this.tweenPromise(ring, {
          scale: ringRadius / 16,
          alpha: 0,
          duration: 240,
          ease: 'Cubic.easeOut',
        }).then(() => ring.destroy()),
      );
    }

    // Pop particles for cleared pieces (lightweight, capped for mobile smoothness)
    const maxParticles = Math.min(wave.cleared.length, 16);
    for (let i = 0; i < maxParticles; i++) {
      const c = wave.cleared[i];
      const pt = this.cellCenter(c.row, c.col);
      const colorHex =
        c.color === 'leaf'
          ? 0x87ba48
          : c.color === 'berry'
            ? 0xed5656
            : c.color === 'drop'
              ? 0x5caeb4
              : c.color === 'flower'
                ? 0xb46de6
                : 0xf4bb42;
      const burst = this.add.circle(pt.x, pt.y, this.tileSize * 0.28, colorHex, 0.9);
      this.fxLayer.add(burst);
      anims.push(
        this.tweenPromise(burst, {
          scale: 1.75,
          alpha: 0,
          duration: 190,
          ease: 'Cubic.easeOut',
        }).then(() => burst.destroy()),
      );
    }

    // Crate splinters
    for (const cr of wave.damagedCrates) {
      const pt = this.cellCenter(cr.row, cr.col);
      const chip = this.add.rectangle(pt.x, pt.y, 16, 12, 0xc68846).setStrokeStyle(2, 0x6b421f);
      this.fxLayer.add(chip);
      anims.push(
        this.tweenPromise(chip, {
          y: pt.y - 26,
          angle: 140,
          alpha: 0,
          duration: 210,
          ease: 'Cubic.easeOut',
        }).then(() => chip.destroy()),
      );
    }

    if (anims.length > 0) {
      await Promise.all(anims);
    } else {
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  private async playShuffleEffect() {
    if (this.bridge.getProgress().settings.reducedMotion) return;
    await this.tweenPromise(this.pieceLayer, { alpha: 0.25, duration: 150, yoyo: true });
  }

  private tweenPromise(target: object, config: Record<string, unknown>): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: target,
        ...config,
        onComplete: () => resolve(),
      });
    });
  }
}
