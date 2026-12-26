import Phaser from 'phaser';
import { GameBridge } from './bridge';
import { ensureGameTextures } from './textureGenerator';
import { GENERATED_IMAGES } from '../data/assetManifest';
import { GARDEN_SLOTS, TASKS } from '../data/world';
import {
  getAvailableTasks,
  getWorldSpeciesPresence,
  isZoneUnlocked,
  WorldSpeciesPresence,
} from '../core/progression';
import { GardenSlot, GameProgress } from '../core/types';
import { sound } from './sound';

const WORLD_W = 1600;
const WORLD_H = 900;

interface LivingSpeciesEntry {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  glow?: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  baseScale: number;
  phase: number;
  speciesId: string;
  motionStyle: WorldSpeciesPresence['motionStyle'];
  isPending: boolean;
}

interface AmbientActor {
  obj: Phaser.GameObjects.Arc | Phaser.GameObjects.Image;
  kind: 'mote' | 'butterfly' | 'bee';
  baseX: number;
  baseY: number;
  phase: number;
  radiusX: number;
  radiusY: number;
  speed: number;
}

export class GardenScene extends Phaser.Scene {
  private bridge!: GameBridge;
  private slotSprites = new Map<string, Phaser.GameObjects.Image>();
  private taskPins = new Map<string, Phaser.GameObjects.Container>();
  private speciesEntries = new Map<string, LivingSpeciesEntry>();
  private ambientActors: AmbientActor[] = [];
  private apiaryBees: AmbientActor[] = [];
  private sunbeams: Phaser.GameObjects.Rectangle[] = [];
  private zoneVeils = new Map<string, Phaser.GameObjects.Container>();
  private lina!: Phaser.GameObjects.Image;
  private noe!: Phaser.GameObjects.Image;
  private unsubscribe?: () => void;

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartX = 0;
  private camStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private panVelX = 0;
  private panVelY = 0;
  private lastEmptyTapTime = 0;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private isPinching = false;
  private longPressTimer?: Phaser.Time.TimerEvent;
  private longPressTriggered = false;
  private hitInteractiveObject = false;
  private elapsed = 0;

  constructor() {
    super({ key: 'GardenScene' });
  }

  init(data: { bridge: GameBridge }) {
    this.bridge = data.bridge;
  }

  preload() {
    if (!this.textures.exists('garden_bg')) {
      this.load.image('garden_bg', GENERATED_IMAGES.gardenTerrainBase);
    }
  }

  create() {
    ensureGameTextures(this);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);

    // Base hand-painted continuous garden terrain
    const bg = this.add.image(WORLD_W / 2, WORLD_H / 2, 'garden_bg');
    bg.setDisplaySize(WORLD_W, WORLD_H);
    bg.setDepth(0);

    // Create interactive slots
    for (const slot of GARDEN_SLOTS) {
      const sprite = this.add.image(slot.x, slot.y, this.resolveSlotTexture(slot, this.bridge.getProgress()));
      sprite.setDepth(slot.depth);
      sprite.setInteractive({ useHandCursor: true });

      let pressedOnSlot = false;
      sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        this.hitInteractiveObject = true;
        pressedOnSlot = true;
        this.longPressTriggered = false;
        const prog = this.bridge.getProgress();
        const isRestored = slot.taskId ? Boolean(prog.completedTasks[slot.taskId]) : false;

        // Long-press (450ms) on restored customizable slot opens 3-appearance selector
        if (isRestored && slot.variants && slot.variants.length > 0) {
          this.longPressTimer?.remove(false);
          this.longPressTimer = this.time.delayedCall(450, () => {
            if (!this.isDragging && pressedOnSlot) {
              this.longPressTriggered = true;
              sound.click();
              this.bridge.getCallbacks().onRequestCustomizeSlot(slot.id);
            }
          });
        }
      });

      sprite.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        this.longPressTimer?.remove(false);
        const wasPressed = pressedOnSlot;
        pressedOnSlot = false;
        if (!wasPressed || this.isDragging || this.longPressTriggered) return;
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        this.handleSlotTap(slot);
      });

      sprite.on('pointerout', () => {
        pressedOnSlot = false;
        this.longPressTimer?.remove(false);
      });

      this.slotSprites.set(slot.id, sprite);
    }

    // Characters (painterly in-world sprites matching portraits)
    this.lina = this.add.image(505, 665, 'char_lina').setDepth(42).setScale(0.86);
    this.noe = this.add.image(1240, 415, 'char_noe').setDepth(42).setScale(0.86);

    // Subtle zone veils for still-locked zones (Zone 2 & Zone 3)
    this.createZoneVeil('coin_sauvage', 440, 295, 'Le coin sauvage', 'Termine le banc d’observation');
    this.createZoneVeil('petit_rucher', 1175, 315, 'Le petit rucher', 'Plante le noisetier pour ouvrir');

    // Warm angled morning sunbeams drifting softly across the garden canopy
    const beamConfigs = [
      { x: 340, y: 240, w: 120, h: 680, alpha: 0.055 },
      { x: 860, y: 210, w: 150, h: 720, alpha: 0.05 },
      { x: 1320, y: 260, w: 115, h: 650, alpha: 0.045 },
    ];
    for (const cfg of beamConfigs) {
      const beam = this.add
        .rectangle(cfg.x, cfg.y, cfg.w, cfg.h, 0xfff6cf, cfg.alpha)
        .setAngle(-22)
        .setDepth(54);
      this.sunbeams.push(beam);
    }

    // Warm sunlit floating pollen motes
    for (let i = 0; i < 10; i++) {
      const x = 180 + i * 140;
      const y = 170 + ((i * 149) % 560);
      const mote = this.add.circle(x, y, i % 2 === 0 ? 3.4 : 2.5, 0xfff5c4, 0.56).setDepth(55);
      this.ambientActors.push({
        obj: mote,
        kind: 'mote',
        baseX: x,
        baseY: y,
        phase: i * 1.15,
        radiusX: 22,
        radiusY: 14,
        speed: 0.62 + (i % 3) * 0.22,
      });
    }

    // Wandering meadow butterflies (gentle living sanctuary ambiance)
    const butterflySpots = [
      { x: 640, y: 630, rx: 46, ry: 22, speed: 0.58 },
      { x: 930, y: 575, rx: 52, ry: 26, speed: 0.52 },
      { x: 520, y: 390, rx: 42, ry: 20, speed: 0.64 },
    ];
    butterflySpots.forEach((spot, idx) => {
      const bfly = this.add.image(spot.x, spot.y, 'ambient_butterfly').setScale(0.74).setAlpha(0.88).setDepth(56);
      this.ambientActors.push({
        obj: bfly,
        kind: 'butterfly',
        baseX: spot.x,
        baseY: spot.y,
        phase: idx * 2.1,
        radiusX: spot.rx,
        radiusY: spot.ry,
        speed: spot.speed,
      });
    });

    // Enable second touch pointer for natural mobile two-finger pinch-to-zoom
    this.input.addPointer(1);

    // Camera pan & zoom controls
    this.setupCameraControls();
    this.fitCameraToViewport();
    this.applyInitialCameraFocus();

    // Resize listener
    this.scale.on('resize', this.handleResize, this);

    // Render dynamic state from progress
    this.syncFromProgress(this.bridge.getProgress());

    // Subscribe to React bridge commands
    this.unsubscribe = this.bridge.subscribe((cmd) => {
      if (!this.scene.isActive('GardenScene')) return;
      const reduced = this.bridge.getProgress().settings.reducedMotion;
      if (cmd.type === 'sync_progress') {
        this.syncFromProgress(cmd.progress);
      } else if (cmd.type === 'focus_slot') {
        const slot = GARDEN_SLOTS.find((s) => s.id === cmd.slotId);
        if (slot) {
          this.panVelX = 0;
          this.panVelY = 0;
          this.bridge.setLastGardenFocus({ x: slot.x, y: slot.y });
          this.cameras.main.pan(slot.x, slot.y, reduced ? 10 : 480, 'Cubic.easeOut');
          if (!reduced) this.spawnMeadowRipple(slot.x, slot.y, 0xf8cf55);
        }
      } else if (cmd.type === 'focus_zone') {
        const centers: Record<'jardin_retrouve' | 'coin_sauvage' | 'petit_rucher', { x: number; y: number }> = {
          jardin_retrouve: { x: 675, y: 615 },
          coin_sauvage: { x: 445, y: 305 },
          petit_rucher: { x: 1170, y: 325 },
        };
        const target = centers[cmd.zoneId];
        if (target) {
          this.panVelX = 0;
          this.panVelY = 0;
          this.bridge.setLastGardenFocus(target);
          const cam = this.cameras.main;
          const minZoom = this.getMinCoverZoom();
          const cozyZoneZoom = Phaser.Math.Clamp(Math.max(cam.zoom, minZoom * 1.22), minZoom, this.getMaxZoom());
          cam.pan(target.x, target.y, reduced ? 10 : 520, 'Cubic.easeOut');
          if (Math.abs(cozyZoneZoom - cam.zoom) > 0.02) {
            cam.zoomTo(cozyZoneZoom, reduced ? 10 : 480, 'Cubic.easeOut');
          }
          if (!reduced) this.spawnMeadowRipple(target.x, target.y, 0xfff2be);
        }
      } else if (cmd.type === 'focus_species') {
        const entry = Array.from(this.speciesEntries.values()).find((e) => e.speciesId === cmd.speciesId);
        if (entry) {
          this.panVelX = 0;
          this.panVelY = 0;
          this.bridge.setLastGardenFocus({ x: entry.baseX, y: entry.baseY });
          const minZoom = this.getMinCoverZoom();
          const targetZoom = Phaser.Math.Clamp(Math.max(minZoom * 1.18, 1.24), minZoom, this.getMaxZoom());
          this.cameras.main.pan(entry.baseX, entry.baseY, reduced ? 10 : 520, 'Cubic.easeOut');
          this.cameras.main.zoomTo(targetZoom, reduced ? 10 : 460, 'Cubic.easeOut');
          if (!reduced) {
            this.time.delayedCall(260, () => {
              if (this.scene.isActive('GardenScene')) {
                this.spawnMeadowRipple(entry.baseX, entry.baseY, 0xf8cf55);
              }
            });
          }
        }
      } else if (cmd.type === 'garden_zoom') {
        const cam = this.cameras.main;
        const nextZoom = Phaser.Math.Clamp(cam.zoom + cmd.delta, this.getMinCoverZoom(), this.getMaxZoom());
        cam.zoomTo(nextZoom, reduced ? 10 : 220, 'Cubic.easeOut');
      } else if (cmd.type === 'celebrate_task') {
        this.playTaskAnimation(cmd.taskId, cmd.slotId);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.saveCurrentCameraFocus();
      this.scale.off('resize', this.handleResize, this);
      this.unsubscribe?.();
    });
  }

  private saveCurrentCameraFocus() {
    const cam = this.cameras?.main;
    if (!cam) return;
    this.bridge.setLastGardenFocus({
      x: Math.round(cam.midPoint.x),
      y: Math.round(cam.midPoint.y),
    });
  }

  private applyInitialCameraFocus() {
    const cam = this.cameras.main;
    const savedFocus = this.bridge.getLastGardenFocus();
    if (savedFocus) {
      cam.centerOn(savedFocus.x, savedFocus.y);
      return;
    }

    // Center directly on the first actionable task (e.g., J01 passage on fresh start)
    // so both mobile (375px) and desktop immediately frame the next objective and Lina.
    const progress = this.bridge.getProgress();
    const available = getAvailableTasks(progress);
    const firstTask = available[0];
    if (firstTask) {
      const slot = GARDEN_SLOTS.find((s) => s.id === firstTask.slotId);
      if (slot) {
        const focusX = firstTask.id === 'J01' ? slot.x + 36 : slot.x;
        const focusY = firstTask.id === 'J01' ? slot.y - 36 : slot.y;
        cam.centerOn(focusX, focusY);
        this.bridge.setLastGardenFocus({ x: focusX, y: focusY });
        return;
      }
    }

    // Fallback when all 15 tasks are done: frame the apiary/garden overview
    const fallback = progress.completedTasks['A03'] ? { x: 1170, y: 330 } : { x: 760, y: 600 };
    cam.centerOn(fallback.x, fallback.y);
    this.bridge.setLastGardenFocus(fallback);
  }

  private createZoneVeil(zoneId: string, x: number, y: number, title: string, hint: string) {
    const container = this.add.container(x, y).setDepth(48);
    const mist = this.add.image(0, 0, 'zone_mist').setDisplaySize(520, 300).setAlpha(0.76);
    const post = this.add.rectangle(0, 42, 14, 34, 0x7b4c22).setStrokeStyle(2.5, 0x4b2c10);
    const plaqueBg = this.add.image(0, -4, 'zone_plaque');
    const titleText = this.add
      .text(0, -17, title, {
        fontFamily: 'Fraunces, Georgia, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2d241b',
      })
      .setOrigin(0.5);
    const hintText = this.add
      .text(0, 7, hint, {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '12px',
        fontStyle: '600',
        color: '#6b421f',
      })
      .setOrigin(0.5);

    container.add([mist, post, plaqueBg, titleText, hintText]);
    this.zoneVeils.set(zoneId, container);
  }

  private resolveSlotTexture(slot: GardenSlot, progress: GameProgress): string {
    if (slot.futureOnly) return slot.id;
    const isRestored = slot.taskId ? Boolean(progress.completedTasks[slot.taskId]) : false;
    if (!isRestored) {
      return `${slot.id}_before`;
    }
    if (slot.variants && slot.variants.length > 0) {
      const chosen = progress.slotVariants[slot.id] ?? slot.variants[0].id;
      const key = `${slot.id}_${chosen}`;
      if (this.textures.exists(key)) return key;
    }
    return `${slot.id}_after`;
  }

  private handleSlotTap(slot: GardenSlot) {
    const prog = this.bridge.getProgress();
    if (slot.futureOnly) {
      sound.click();
      this.bridge.getCallbacks().onShowToast(slot.futureLabel ?? 'Emplacement réservé pour un futur chapitre.');
      return;
    }
    if (!isZoneUnlocked(prog, slot.zoneId)) {
      sound.click();
      this.bridge.getCallbacks().onShowToast('Termine les travaux de la zone précédente pour ouvrir ce passage.');
      return;
    }

    const available = getAvailableTasks(prog);
    const matchingTask = available.find((t) => t.slotId === slot.id);
    if (matchingTask) {
      sound.click();
      this.bridge.getCallbacks().onSelectTaskPin(matchingTask.id);
      return;
    }

    const isRestored = slot.taskId ? Boolean(prog.completedTasks[slot.taskId]) : false;
    if (isRestored) {
      // Apiary slots open Apiary modal when tapped
      if (
        (slot.id === 'slot_ruche_1' || slot.id === 'slot_observation_ruche' || slot.id === 'slot_recolte') &&
        prog.completedTasks['A03']
      ) {
        sound.click();
        this.bridge.getCallbacks().onOpenApiary();
        return;
      }
      // Restored customizable slots allow quick tap or long-press customization
      if (slot.variants && slot.variants.length > 0) {
        sound.click();
        this.bridge.getCallbacks().onRequestCustomizeSlot(slot.id);
        return;
      }
    }
  }

  private syncFromProgress(progress: GameProgress) {
    // Update every slot texture
    for (const slot of GARDEN_SLOTS) {
      const sprite = this.slotSprites.get(slot.id);
      if (!sprite) continue;
      const key = this.resolveSlotTexture(slot, progress);
      if (this.textures.exists(key) && sprite.texture.key !== key) {
        sprite.setTexture(key);
      }
    }

    // Show/hide Noé once Apiary shelter (A01) is completed
    this.noe.setVisible(Boolean(progress.completedTasks['A01']));

    // Sunbeams respect low-graphics setting
    const hideAtmosphere = progress.settings.lowGraphicsQuality;
    for (const beam of this.sunbeams) {
      beam.setVisible(!hideAtmosphere);
    }

    // Foraging bees appear around the restored apiary & melliferous flowers
    for (const bee of this.apiaryBees) bee.obj.destroy();
    this.apiaryBees = [];
    if (progress.completedTasks['A02'] || progress.completedTasks['A03']) {
      const beeCount = progress.completedTasks['A03'] ? 4 : 2;
      const anchorX = progress.completedTasks['A03'] ? 1165 : 1075;
      const anchorY = progress.completedTasks['A03'] ? 335 : 415;
      for (let i = 0; i < beeCount; i++) {
        const bx = anchorX + (i - 1.5) * 34;
        const by = anchorY + (i % 2 === 0 ? -18 : 22);
        const beeImg = this.add.image(bx, by, 'ambient_bee').setScale(0.84).setDepth(57);
        this.apiaryBees.push({
          obj: beeImg,
          kind: 'bee',
          baseX: bx,
          baseY: by,
          phase: i * 1.55,
          radiusX: 38 + i * 8,
          radiusY: 18 + (i % 2) * 8,
          speed: 1.45 + i * 0.18,
        });
      }
    }

    // Update zone veils
    for (const [zoneId, veil] of this.zoneVeils.entries()) {
      veil.setVisible(!isZoneUnlocked(progress, zoneId));
    }

    // Rebuild available task golden star pins
    for (const pin of this.taskPins.values()) pin.destroy();
    this.taskPins.clear();

    const availableTasks = getAvailableTasks(progress);
    for (const task of availableTasks) {
      const slot = GARDEN_SLOTS.find((s) => s.id === task.slotId);
      if (!slot) continue;
      const container = this.add.container(slot.x, slot.y - 54).setDepth(60);
      const pinImg = this.add.image(0, 0, 'pin_task').setScale(0.76);
      const canAfford = progress.stars >= task.starCost;
      const costBadge = this.add
        .text(0, 32, `${task.starCost} ★`, {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: '12px',
          fontStyle: '800',
          color: canAfford ? '#ffffff' : '#3a2207',
          backgroundColor: canAfford ? '#246A43' : '#FFF1D0',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);

      container.add([pinImg, costBadge]);
      container.setSize(68, 86);
      container.setInteractive({ useHandCursor: true });
      let pressedPin = false;
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        this.hitInteractiveObject = true;
        pressedPin = true;
      });
      container.on('pointerout', () => {
        pressedPin = false;
      });
      container.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        const wasPressed = pressedPin;
        pressedPin = false;
        if (!wasPressed || this.isDragging) return;
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        sound.click();
        this.bridge.getCallbacks().onSelectTaskPin(task.id);
      });
      this.taskPins.set(task.id, container);
    }

    // Rebuild living species presence in habitats (both pending observations AND already discovered species!)
    for (const entry of this.speciesEntries.values()) entry.container.destroy();
    this.speciesEntries.clear();

    const livingSpecies = getWorldSpeciesPresence(progress);
    livingSpecies.forEach((presence, index) => {
      const slot = GARDEN_SLOTS.find((s) => s.id === presence.slotId);
      if (!slot) return;
      const x = slot.x + presence.offsetX;
      const y = slot.y + presence.offsetY;
      const container = this.add.container(x, y).setDepth(presence.isPendingObservation ? 65 : 52);

      const obsStageKey = `world_${presence.observationId}`;
      const baseSpeciesKey = `world_${presence.speciesId}`;
      const textureKey = this.textures.exists(obsStageKey)
        ? obsStageKey
        : this.textures.exists(baseSpeciesKey)
          ? baseSpeciesKey
          : 'pin_species';

      let glow: Phaser.GameObjects.Arc | undefined;
      const children: Phaser.GameObjects.GameObject[] = [];

      if (presence.isPendingObservation) {
        glow = this.add.circle(0, 0, 27, 0x5caeb4, 0.3);
        glow.setStrokeStyle(2, 0xfff5d4, 0.72);
        children.push(glow);
      }

      const baseScale = presence.isPendingObservation ? 0.94 : 0.86;
      const spImg = this.add.image(0, 0, textureKey).setScale(baseScale);
      children.push(spImg);

      if (presence.isPendingObservation) {
        const pinBadge = this.add.image(21, -24, 'pin_species').setScale(0.42);
        children.push(pinBadge);
      }

      container.add(children);
      container.setSize(64, 64);
      container.setInteractive({ useHandCursor: true });
      let pressedSpecies = false;
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        this.hitInteractiveObject = true;
        pressedSpecies = true;
      });
      container.on('pointerout', () => {
        pressedSpecies = false;
      });
      container.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        const wasPressed = pressedSpecies;
        pressedSpecies = false;
        if (!wasPressed || this.isDragging) return;
        if (pointer.event && pointer.event.target !== this.game.canvas) return;

        // Joyful tactile greeting reaction when tapping a living creature or plant
        const isBird = presence.speciesId === 'rougegorge' || presence.speciesId === 'mesange';
        if (presence.isPendingObservation) {
          sound.discover();
        } else if (isBird) {
          sound.birdChirp();
        } else {
          sound.gardenTap();
        }
        if (!this.bridge.getProgress().settings.reducedMotion) {
          this.spawnMeadowRipple(container.x, container.y, presence.isPendingObservation ? 0xf8cf55 : 0x87ba48);
          this.tweens.add({
            targets: spImg,
            scaleX: baseScale * 1.18,
            scaleY: baseScale * 1.18,
            duration: 110,
            yoyo: true,
            ease: 'Back.easeOut',
          });
        }
        this.bridge
          .getCallbacks()
          .onSelectSpeciesObservation(presence.speciesId, presence.observationId, presence.isPendingObservation);
      });

      this.speciesEntries.set(presence.key, {
        container,
        sprite: spImg,
        glow,
        baseX: x,
        baseY: y,
        baseScale,
        phase: index * 1.15,
        speciesId: presence.speciesId,
        motionStyle: presence.motionStyle,
        isPending: presence.isPendingObservation,
      });
    });
  }

  private spawnMeadowRipple(x: number, y: number, color = 0xfff3c4) {
    const ring = this.add.circle(x, y, 8, color, 0.22).setDepth(68);
    ring.setStrokeStyle(2.5, color, 0.85);
    this.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    if (!this.bridge.getProgress().settings.lowGraphicsQuality) {
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
        const dot = this.add.circle(x, y, 3, i % 2 === 0 ? color : 0xfffbe0, 0.9).setDepth(69);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(ang) * 24,
          y: y + Math.sin(ang) * 16 - 10,
          alpha: 0,
          scale: 0.3,
          duration: 380,
          ease: 'Cubic.easeOut',
          onComplete: () => dot.destroy(),
        });
      }
    }
  }

  private playTaskAnimation(taskId: string, slotId: string) {
    const slot = GARDEN_SLOTS.find((s) => s.id === slotId);
    if (!slot) return;
    const reduced = this.bridge.getProgress().settings.reducedMotion;
    const task = TASKS.find((t) => t.id === taskId);

    // Pan camera smoothly to the transformed slot & remember focus
    this.bridge.setLastGardenFocus({ x: slot.x, y: slot.y });
    this.cameras.main.pan(slot.x, slot.y, reduced ? 10 : 450, 'Cubic.easeOut');

    // Move Lina (or Noé for apiary tasks) near the slot with a happy arrival hop
    const actor = task?.zoneId === 'petit_rucher' && this.noe.visible ? this.noe : this.lina;
    const targetActorX = Phaser.Math.Clamp(slot.x - 74, 120, WORLD_W - 120);
    const targetActorY = Phaser.Math.Clamp(slot.y + 18, 120, WORLD_H - 120);
    this.tweens.add({
      targets: actor,
      x: targetActorX,
      y: targetActorY,
      duration: reduced ? 10 : 520,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (reduced) return;
        this.tweens.add({
          targets: actor,
          y: targetActorY - 12,
          duration: 140,
          yoyo: true,
          repeat: 1,
          ease: 'Quad.easeOut',
        });
      },
    });

    // Spring reveal + sunlit ring & botanical petal burst on the transformed slot sprite
    const sprite = this.slotSprites.get(slotId);
    if (sprite && !reduced) {
      sprite.setScale(0.62);
      this.tweens.add({
        targets: sprite,
        scaleX: 1,
        scaleY: 1,
        duration: 540,
        ease: 'Back.easeOut',
      });

      this.spawnMeadowRipple(slot.x, slot.y, 0xf8cf55);

      const colors = [0xfff1d0, 0xf4bb42, 0x87ba48, 0xed765c];
      for (let i = 0; i < 14; i++) {
        const angle = (i * Math.PI * 2) / 14;
        const p = this.add.circle(slot.x, slot.y, 5.5, colors[i % colors.length], 0.95).setDepth(70);
        this.tweens.add({
          targets: p,
          x: slot.x + Math.cos(angle) * (58 + (i % 3) * 20),
          y: slot.y + Math.sin(angle) * (38 + (i % 2) * 18) - 22,
          alpha: 0,
          scale: 0.28,
          duration: 720,
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy(),
        });
      }
    }
  }

  private getMinCoverZoom(): number {
    return Math.max(this.scale.width / WORLD_W, this.scale.height / WORLD_H);
  }

  private getMaxZoom(): number {
    return Math.max(this.getMinCoverZoom() * 1.9, 1.72);
  }

  private fitCameraToViewport() {
    const cam = this.cameras.main;
    const coverZoom = this.getMinCoverZoom();
    const defaultZoom = this.scale.width < 640 ? Math.max(coverZoom, 1.02) : Math.max(coverZoom, 1.0);
    cam.setZoom(defaultZoom);
  }

  private handleResize() {
    this.fitCameraToViewport();
    const saved = this.bridge.getLastGardenFocus();
    if (saved) {
      this.cameras.main.centerOn(saved.x, saved.y);
    }
  }

  private setupCameraControls() {
    const cam = this.cameras.main;

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;
      if (p1.isDown && p2.isDown) {
        this.isPinching = true;
        this.isDragging = true;
        this.panVelX = 0;
        this.panVelY = 0;
        this.longPressTimer?.remove(false);
        this.pinchStartDist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        this.pinchStartZoom = cam.zoom;
        return;
      }

      this.isDragging = false;
      this.isPinching = false;
      this.hitInteractiveObject = false;
      this.panVelX = 0;
      this.panVelY = 0;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.lastPointerX = pointer.x;
      this.lastPointerY = pointer.y;
      this.camStartX = cam.scrollX;
      this.camStartY = cam.scrollY;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;

      // Two-finger pinch-to-zoom on touch screens
      if (this.isPinching && p1.isDown && p2.isDown) {
        const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        if (this.pinchStartDist > 10) {
          const factor = dist / this.pinchStartDist;
          const nextZoom = Phaser.Math.Clamp(this.pinchStartZoom * factor, this.getMinCoverZoom(), this.getMaxZoom());
          cam.setZoom(nextZoom);
        }
        return;
      }

      if (!pointer.isDown || this.isPinching) return;
      const dx = pointer.x - this.dragStartX;
      const dy = pointer.y - this.dragStartY;
      if (Math.hypot(dx, dy) > 8) {
        this.isDragging = true;
        this.longPressTimer?.remove(false);
      }
      if (this.isDragging) {
        const stepDx = pointer.x - this.lastPointerX;
        const stepDy = pointer.y - this.lastPointerY;
        cam.scrollX = this.camStartX - dx / cam.zoom;
        cam.scrollY = this.camStartY - dy / cam.zoom;
        // Track inertial momentum velocity in world-space px/frame
        this.panVelX = (-stepDx / cam.zoom) * 0.82;
        this.panVelY = (-stepDy / cam.zoom) * 0.82;
      }
      this.lastPointerX = pointer.x;
      this.lastPointerY = pointer.y;
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.isPinching) {
        if (!this.input.pointer1.isDown || !this.input.pointer2.isDown) {
          this.isPinching = false;
          this.saveCurrentCameraFocus();
        }
        return;
      }

      if (this.isDragging) {
        this.saveCurrentCameraFocus();
      } else if (
        !this.hitInteractiveObject &&
        pointer.event &&
        pointer.event.target === this.game.canvas
      ) {
        const now = Date.now();
        const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
        const reduced = this.bridge.getProgress().settings.reducedMotion;

        // Double-tap empty meadow to smoothly toggle cozy close-up zoom
        if (now - this.lastEmptyTapTime < 310) {
          this.lastEmptyTapTime = 0;
          const minZoom = this.getMinCoverZoom();
          const closeZoom = Phaser.Math.Clamp(Math.max(minZoom * 1.32, 1.32), minZoom, this.getMaxZoom());
          const targetZoom = cam.zoom > minZoom + 0.16 ? minZoom : closeZoom;
          cam.pan(worldPt.x, worldPt.y, reduced ? 10 : 320, 'Cubic.easeOut');
          cam.zoomTo(targetZoom, reduced ? 10 : 320, 'Cubic.easeOut');
          this.bridge.setLastGardenFocus({ x: Math.round(worldPt.x), y: Math.round(worldPt.y) });
          sound.gardenTap();
          if (!reduced) this.spawnMeadowRipple(worldPt.x, worldPt.y, 0xf8cf55);
        } else {
          this.lastEmptyTapTime = now;
          if (!reduced) {
            sound.gardenTap();
            this.spawnMeadowRipple(worldPt.x, worldPt.y, 0xfff2be);
          }
        }
      }
      this.time.delayedCall(20, () => {
        this.isDragging = false;
      });
    });

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objs: unknown, _dx: number, dy: number) => {
      const nextZoom = Phaser.Math.Clamp(cam.zoom - dy * 0.0008, this.getMinCoverZoom(), this.getMaxZoom());
      cam.setZoom(nextZoom);
      this.saveCurrentCameraFocus();
    });
  }

  update(_time: number, delta: number) {
    const settings = this.bridge.getProgress().settings;

    // Smooth inertial momentum glide after swipe pan release
    if (!this.isDragging && !this.isPinching && !settings.reducedMotion) {
      if (Math.abs(this.panVelX) > 0.25 || Math.abs(this.panVelY) > 0.25) {
        const cam = this.cameras.main;
        cam.scrollX += this.panVelX;
        cam.scrollY += this.panVelY;
        const damp = Math.pow(0.88, Math.min(delta, 50) / 16.67);
        this.panVelX *= damp;
        this.panVelY *= damp;
      } else if (this.panVelX !== 0 || this.panVelY !== 0) {
        this.panVelX = 0;
        this.panVelY = 0;
        this.saveCurrentCameraFocus();
      }
    }

    if (settings.reducedMotion) return;
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    // Gentle living breathing idle on Lina & Noé
    const breathe = Math.sin(this.elapsed * 2.1);
    if (this.lina) {
      this.lina.setScale(0.86 - breathe * 0.012, 0.86 + breathe * 0.018);
    }
    if (this.noe && this.noe.visible) {
      const noeBreathe = Math.sin(this.elapsed * 1.9 + 1.4);
      this.noe.setScale(0.86 - noeBreathe * 0.012, 0.86 + noeBreathe * 0.018);
    }

    // Softly drifting morning sunbeams
    if (!settings.lowGraphicsQuality) {
      this.sunbeams.forEach((beam, i) => {
        beam.setAlpha(0.042 + Math.sin(this.elapsed * 0.55 + i * 1.8) * 0.018);
      });
    }

    // Gentle pin bobbing
    let idx = 0;
    for (const pin of this.taskPins.values()) {
      pin.list[0] && ((pin.list[0] as Phaser.GameObjects.Image).y = Math.sin(this.elapsed * 3.1 + idx) * 4.5);
      idx++;
    }

    // Species-authentic habitat behavioral loops (resting pauses, double-hops, foraging arcs, breeze wave)
    for (const entry of this.speciesEntries.values()) {
      const t = this.elapsed + entry.phase;
      if (entry.glow) {
        entry.glow.setScale(1 + Math.sin(t * 3.5) * 0.14);
      }
      switch (entry.motionStyle) {
        case 'flutter': {
          // Graceful figure-8 flight alternating with brief resting perches
          const restCycle = Math.sin(t * 0.55);
          const activity = restCycle > -0.35 ? 1 : 0.15;
          entry.container.x = entry.baseX + Math.sin(t * 1.35) * 14 * activity;
          entry.container.y = entry.baseY + Math.sin(t * 2.7) * 7 * activity;
          const flap = 1 - Math.abs(Math.sin(t * (activity > 0.5 ? 7.5 : 1.6))) * 0.18;
          entry.sprite.setScale(entry.baseScale * flap, entry.baseScale);
          entry.sprite.setRotation(Math.sin(t * 2.2) * 0.12 * activity);
          break;
        }
        case 'buzz': {
          entry.container.x = entry.baseX + Math.cos(t * 2.15) * 12;
          entry.container.y = entry.baseY + Math.sin(t * 4.3) * 5.5;
          entry.sprite.setFlipX(Math.sin(t * 2.15) > 0);
          break;
        }
        case 'hop': {
          // Curious double-hop followed by a calm watchful pause
          const cycle = t % 3.6;
          let hopY = 0;
          if (cycle < 0.45) {
            hopY = Math.sin((cycle / 0.45) * Math.PI) * 7.5;
          } else if (cycle > 0.65 && cycle < 1.05) {
            hopY = Math.sin(((cycle - 0.65) / 0.4) * Math.PI) * 5;
          }
          entry.container.y = entry.baseY - hopY;
          entry.sprite.setRotation(cycle > 1.5 && cycle < 2.4 ? 0.08 : 0);
          break;
        }
        case 'crawl': {
          // Stop-and-sniff rhythmic exploration
          const step = Math.sin(t * 0.75);
          const pauseSmooth = Math.sin(t * 0.75) * 0.8 + Math.sin(t * 1.5) * 0.2;
          entry.container.x = entry.baseX + pauseSmooth * 6.5;
          entry.sprite.setFlipX(Math.cos(t * 0.75) < 0);
          entry.sprite.setRotation(Math.sin(t * 2.6) * (Math.abs(step) < 0.7 ? 0.05 : 0.01));
          break;
        }
        case 'sway': {
          // Traveling meadow breeze wave across garden plants
          const breeze = Math.sin(this.elapsed * 1.45 + entry.baseX * 0.007);
          entry.sprite.setRotation(breeze * 0.075);
          break;
        }
      }
    }

    // Ambient sunlit motes, wandering meadow butterflies & foraging apiary bees
    const updateActor = (a: AmbientActor) => {
      const t = this.elapsed * a.speed + a.phase;
      if (a.kind === 'mote') {
        a.obj.x = a.baseX + Math.cos(t) * a.radiusX;
        a.obj.y = a.baseY + Math.sin(t * 0.8) * a.radiusY;
        a.obj.setAlpha(0.32 + Math.sin(t * 1.4) * 0.24);
      } else if (a.kind === 'butterfly') {
        const vx = Math.cos(t);
        a.obj.x = a.baseX + Math.sin(t) * a.radiusX;
        a.obj.y = a.baseY + Math.sin(t * 2) * a.radiusY;
        const img = a.obj as Phaser.GameObjects.Image;
        img.setFlipX(vx < 0);
        img.setScale(0.74 * (0.72 + Math.abs(Math.sin(this.elapsed * 7.2 + a.phase)) * 0.28), 0.74);
      } else {
        const vx = -Math.sin(t);
        a.obj.x = a.baseX + Math.cos(t) * a.radiusX;
        a.obj.y = a.baseY + Math.sin(t * 2) * a.radiusY;
        (a.obj as Phaser.GameObjects.Image).setFlipX(vx < 0);
      }
    };

    for (const a of this.ambientActors) updateActor(a);
    for (const b of this.apiaryBees) updateActor(b);
  }
}
