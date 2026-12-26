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
  phase: number;
  motionStyle: WorldSpeciesPresence['motionStyle'];
  isPending: boolean;
}

export class GardenScene extends Phaser.Scene {
  private bridge!: GameBridge;
  private slotSprites = new Map<string, Phaser.GameObjects.Image>();
  private taskPins = new Map<string, Phaser.GameObjects.Container>();
  private speciesEntries = new Map<string, LivingSpeciesEntry>();
  private ambientActors: Array<{ obj: Phaser.GameObjects.Arc | Phaser.GameObjects.Image; baseX: number; baseY: number; phase: number; radiusX: number; radiusY: number; speed: number }> = [];
  private zoneVeils = new Map<string, Phaser.GameObjects.Container>();
  private lina!: Phaser.GameObjects.Image;
  private noe!: Phaser.GameObjects.Image;
  private unsubscribe?: () => void;

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartX = 0;
  private camStartY = 0;
  private longPressTimer?: Phaser.Time.TimerEvent;
  private longPressTriggered = false;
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

    // Subtle warm sunlit floating motes (calm, relaxing ambiance)
    for (let i = 0; i < 8; i++) {
      const x = 220 + i * 175;
      const y = 180 + ((i * 137) % 520);
      const mote = this.add.circle(x, y, 3.2, 0xfff3c4, 0.52).setDepth(55);
      this.ambientActors.push({
        obj: mote,
        baseX: x,
        baseY: y,
        phase: i * 1.1,
        radiusX: 18,
        radiusY: 12,
        speed: 0.7 + (i % 3) * 0.25,
      });
    }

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
      if (cmd.type === 'sync_progress') {
        this.syncFromProgress(cmd.progress);
      } else if (cmd.type === 'focus_slot') {
        const slot = GARDEN_SLOTS.find((s) => s.id === cmd.slotId);
        if (slot) {
          this.bridge.setLastGardenFocus({ x: slot.x, y: slot.y });
          this.cameras.main.pan(
            slot.x,
            slot.y,
            this.bridge.getProgress().settings.reducedMotion ? 10 : 480,
            'Cubic.easeOut',
          );
        }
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
    const post = this.add.rectangle(0, 36, 14, 34, 0x7b4c22).setStrokeStyle(2.5, 0x4b2c10);
    const plaqueBg = this.add.image(0, -4, 'zone_plaque');
    const titleText = this.add
      .text(0, -14, title, {
        fontFamily: 'Fraunces, Georgia, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2d241b',
      })
      .setOrigin(0.5);
    const hintText = this.add
      .text(0, 10, hint, {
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
      // Pending observations float slightly higher in depth so the binocular marker is always crisp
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
        glow = this.add.circle(0, 0, 28, 0x5caeb4, 0.34);
        children.push(glow);
      }

      const spImg = this.add
        .image(0, 0, textureKey)
        .setScale(presence.isPendingObservation ? 0.84 : 0.72);
      children.push(spImg);

      if (presence.isPendingObservation) {
        const pinBadge = this.add.image(20, -24, 'pin_species').setScale(0.42);
        children.push(pinBadge);
      }

      container.add(children);
      container.setSize(62, 62);
      container.setInteractive({ useHandCursor: true });
      let pressedSpecies = false;
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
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
        if (presence.isPendingObservation) {
          sound.discover();
        } else {
          sound.click();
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
        phase: index * 1.15,
        motionStyle: presence.motionStyle,
        isPending: presence.isPendingObservation,
      });
    });
  }

  private playTaskAnimation(taskId: string, slotId: string) {
    const slot = GARDEN_SLOTS.find((s) => s.id === slotId);
    if (!slot) return;
    const reduced = this.bridge.getProgress().settings.reducedMotion;
    const task = TASKS.find((t) => t.id === taskId);

    // Pan camera smoothly to the transformed slot & remember focus
    this.bridge.setLastGardenFocus({ x: slot.x, y: slot.y });
    this.cameras.main.pan(slot.x, slot.y, reduced ? 10 : 450, 'Cubic.easeOut');

    // Move Lina (or Noé for apiary tasks) near the slot
    const actor = task?.zoneId === 'petit_rucher' && this.noe.visible ? this.noe : this.lina;
    this.tweens.add({
      targets: actor,
      x: Phaser.Math.Clamp(slot.x - 74, 120, WORLD_W - 120),
      y: Phaser.Math.Clamp(slot.y + 18, 120, WORLD_H - 120),
      duration: reduced ? 10 : 520,
      ease: 'Cubic.easeOut',
    });

    // Spring reveal on the transformed slot sprite
    const sprite = this.slotSprites.get(slotId);
    if (sprite && !reduced) {
      sprite.setScale(0.65);
      this.tweens.add({
        targets: sprite,
        scaleX: 1,
        scaleY: 1,
        duration: 520,
        ease: 'Back.easeOut',
      });

      // Sobriety petal/leaf sparkle burst (12 pooled circles, auto-cleaned)
      const colors = [0xfff1d0, 0xf4bb42, 0x87ba48, 0xed765c];
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI * 2) / 12;
        const p = this.add.circle(slot.x, slot.y, 5.5, colors[i % colors.length], 0.95).setDepth(70);
        this.tweens.add({
          targets: p,
          x: slot.x + Math.cos(angle) * (54 + (i % 3) * 18),
          y: slot.y + Math.sin(angle) * (36 + (i % 2) * 18) - 18,
          alpha: 0,
          scale: 0.3,
          duration: 680,
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy(),
        });
      }
    }
  }

  private fitCameraToViewport() {
    const cam = this.cameras.main;
    const minZoomX = this.scale.width / WORLD_W;
    const minZoomY = this.scale.height / WORLD_H;
    // Ensure garden always fills the viewport with zero black bars
    const coverZoom = Math.max(minZoomX, minZoomY);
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
      this.isDragging = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartX = cam.scrollX;
      this.camStartY = cam.scrollY;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      const dx = pointer.x - this.dragStartX;
      const dy = pointer.y - this.dragStartY;
      if (Math.hypot(dx, dy) > 8) {
        this.isDragging = true;
        this.longPressTimer?.remove(false);
      }
      if (this.isDragging) {
        cam.scrollX = this.camStartX - dx / cam.zoom;
        cam.scrollY = this.camStartY - dy / cam.zoom;
      }
    });

    this.input.on('pointerup', () => {
      if (this.isDragging) {
        this.saveCurrentCameraFocus();
      }
      this.time.delayedCall(20, () => {
        this.isDragging = false;
      });
    });

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objs: unknown, _dx: number, dy: number) => {
      const minZoom = Math.max(this.scale.width / WORLD_W, this.scale.height / WORLD_H);
      const maxZoom = Math.max(minZoom * 1.85, 1.65);
      const nextZoom = Phaser.Math.Clamp(cam.zoom - dy * 0.0008, minZoom, maxZoom);
      cam.setZoom(nextZoom);
      this.saveCurrentCameraFocus();
    });
  }

  update(_time: number, delta: number) {
    if (this.bridge.getProgress().settings.reducedMotion) return;
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    // Gentle pin bobbing
    let idx = 0;
    for (const pin of this.taskPins.values()) {
      pin.list[0] && ((pin.list[0] as Phaser.GameObjects.Image).y = Math.sin(this.elapsed * 3.1 + idx) * 4);
      idx++;
    }

    // Living species habitat motion (subtle, species-appropriate, calm)
    for (const entry of this.speciesEntries.values()) {
      const t = this.elapsed + entry.phase;
      if (entry.glow) {
        entry.glow.setScale(1 + Math.sin(t * 3.5) * 0.14);
      }
      switch (entry.motionStyle) {
        case 'flutter':
          entry.container.x = entry.baseX + Math.sin(t * 1.45) * 11;
          entry.container.y = entry.baseY + Math.sin(t * 2.9) * 6;
          entry.sprite.setRotation(Math.sin(t * 4.2) * 0.12);
          break;
        case 'buzz':
          entry.container.x = entry.baseX + Math.cos(t * 2.1) * 9;
          entry.container.y = entry.baseY + Math.sin(t * 3.4) * 5;
          break;
        case 'hop': {
          const hop = Math.max(0, Math.sin(t * 2.4));
          entry.container.y = entry.baseY - hop * hop * 5;
          break;
        }
        case 'crawl':
          entry.container.x = entry.baseX + Math.sin(t * 0.85) * 4.5;
          entry.sprite.setRotation(Math.sin(t * 1.6) * 0.05);
          break;
        case 'sway':
          entry.sprite.setRotation(Math.sin(t * 1.35) * 0.06);
          break;
      }
    }

    // Ambient sunlit motes
    for (const a of this.ambientActors) {
      a.obj.x = a.baseX + Math.cos(this.elapsed * a.speed + a.phase) * a.radiusX;
      a.obj.y = a.baseY + Math.sin(this.elapsed * a.speed * 0.8 + a.phase) * a.radiusY;
    }
  }
}
