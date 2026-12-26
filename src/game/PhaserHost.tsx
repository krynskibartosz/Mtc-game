import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { GameBridge } from './bridge';
import { GardenScene } from './GardenScene';
import { BoardScene } from './BoardScene';

interface PhaserHostProps {
  bridge: GameBridge;
}

/**
 * Isolated Phaser mount container (mounted once on startup; never re-mounts on React HUD state updates).
 * Uses Phaser.CANVAS for reliable crisp rendering across mobile Safari, desktop, and headless browsers.
 */
export function PhaserHost({ bridge }: PhaserHostProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.CANVAS,
      parent: el,
      width: el.clientWidth || window.innerWidth,
      height: el.clientHeight || window.innerHeight,
      backgroundColor: '#224a30',
      fps: {
        target: 30,
        limit: 30,
        smoothStep: true,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      render: {
        antialias: true,
        roundPixels: false,
      },
      scene: [],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    let isSleeping = false;
    const syncLoopSleep = () => {
      const shouldSleep = document.hidden || bridgeRef.current.isRenderSleeping();
      el.style.pointerEvents = shouldSleep ? 'none' : 'auto';
      for (const sc of game.scene.getScenes(true)) {
        if (sc.input) sc.input.enabled = !shouldSleep;
      }
      if (shouldSleep && !isSleeping) {
        isSleeping = true;
        game.loop.sleep();
      } else if (!shouldSleep && isSleeping) {
        isSleeping = false;
        game.loop.wake();
      }
    };

    // Register scenes without auto-start so only the single authoritative initial scene starts
    const startInitial = () => {
      if (!game.scene.getScene('GardenScene')) {
        game.scene.add('GardenScene', GardenScene, false);
      }
      if (!game.scene.getScene('BoardScene')) {
        game.scene.add('BoardScene', BoardScene, false);
      }
      const mode = bridgeRef.current.getMode();
      const attempt = bridgeRef.current.getProgress().activeAttempt;
      if (mode === 'board' && attempt) {
        game.scene.start('BoardScene', {
          bridge: bridgeRef.current,
          board: attempt.board,
        });
      } else {
        game.scene.start('GardenScene', { bridge: bridgeRef.current });
      }
      // Allow initial scene to paint 2 frames before sleeping if title screen is active
      window.setTimeout(syncLoopSleep, 250);
    };

    if (game.isBooted) {
      startInitial();
    } else {
      game.events.once(Phaser.Core.Events.READY, startInitial);
    }

    // Listen to mode switches and render sleep toggles cleanly
    const unsubscribe = bridgeRef.current.subscribe((cmd) => {
      if (cmd.type === 'switch_mode') {
        el.style.pointerEvents = 'auto';
        if (isSleeping) {
          isSleeping = false;
          game.loop.wake();
        }
        if (cmd.mode === 'board') {
          if (game.scene.isActive('GardenScene')) game.scene.stop('GardenScene');
          const attempt = bridgeRef.current.getProgress().activeAttempt;
          if (attempt) {
            game.scene.start('BoardScene', {
              bridge: bridgeRef.current,
              board: attempt.board,
            });
          }
        } else {
          if (game.scene.isActive('BoardScene')) game.scene.stop('BoardScene');
          game.scene.start('GardenScene', { bridge: bridgeRef.current });
        }
      } else if (cmd.type === 'set_render_sleeping') {
        syncLoopSleep();
      }
    });

    // Pause animation loop when tab is hidden to save battery on phones
    document.addEventListener('visibilitychange', syncLoopSleep);

    return () => {
      document.removeEventListener('visibilitychange', syncLoopSleep);
      unsubscribe();
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-canvas-host"
      className="fixed inset-0 w-full h-full overflow-hidden select-none"
    />
  );
}
