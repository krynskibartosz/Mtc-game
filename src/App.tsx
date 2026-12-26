import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buyExtraMovesTransaction,
  claimLevelVictory,
  clearCompletedAttempt,
  completeHoneyHarvest,
  completeTaskTransaction,
  createInitialProgress,
  finalizeFailedOrAbandonedAttempt,
  getDiscoveredSpeciesCount,
  getNextUncompletedLevelId,
  hasAffordableTask,
  markColonyObserved,
  recordSpeciesObservation,
  refillLivesDemo,
  resolveResumeState,
  setSlotVariant,
  startLevelAttempt,
  syncLifeRegen,
  updateActiveAttemptBoard,
  VictorySummary,
} from './core/progression';
import { createBoardFromLevel } from './core/board';
import { validateGameData } from './core/validation';
import { DialogueLine, GameProgress, HoneyJar, MoveResult, ToolKind } from './core/types';
import { getLevelById, LEVELS } from './data/levels';
import { CHAPTER_COMPLETE_DIALOGUE, GARDEN_SLOTS } from './data/world';
import { clearSavedProgress, importProgressJson, loadProgress, saveProgress } from './persistence/storage';
import { GameBridge } from './game/bridge';
import { PhaserHost } from './game/PhaserHost';
import { sound } from './game/sound';

import { TitleScreen } from './ui/TitleScreen';
import { GardenHud } from './ui/GardenHud';
import { TasksModal } from './ui/TasksModal';
import { VariantPickerBar } from './ui/VariantPickerBar';
import { BiodexModal } from './ui/BiodexModal';
import { SpeciesCardModal } from './ui/SpeciesCardModal';
import { LevelHud } from './ui/LevelHud';
import { LevelSelectModal, LivesModal, OutOfMovesModal, PauseModal, VictoryModal } from './ui/LevelOutcomeModals';
import { ApiaryModal } from './ui/ApiaryModal';
import { WorldMapModal } from './ui/WorldMapModal';
import { DialogueOverlay } from './ui/DialogueOverlay';
import { SettingsModal } from './ui/SettingsModal';

const INTRO_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'lina',
    text: 'Bienvenue dans notre jardin partagé ! Gagne une étoile en match-3 pour rouvrir le petit passage.',
  },
];

export default function App() {
  const initialLoad = useMemo(() => loadProgress(), []);
  const initialResume = useMemo(() => resolveResumeState(initialLoad.progress), [initialLoad.progress]);
  const [progress, setProgress] = useState<GameProgress>(initialResume.progress);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [inTitle, setInTitle] = useState(!autostart);
  const [sceneMode, setSceneMode] = useState<'garden' | 'board'>(initialResume.sceneMode);
  const [activeTool, setActiveTool] = useState<ToolKind | null>(null);
  const [boardBusy, setBoardBusy] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Modals & transient overlays
  const [showTasks, setShowTasks] = useState(false);
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [customizingSlotId, setCustomizingSlotId] = useState<string | null>(null);
  const [showBiodex, setShowBiodex] = useState(false);
  const [biodexInitialSpecies, setBiodexInitialSpecies] = useState<string | null>(null);
  const [pendingSpeciesCard, setPendingSpeciesCard] = useState<{
    speciesId: string;
    observationId: string;
    isNewSpecies: boolean;
  } | null>(null);
  const [showApiary, setShowApiary] = useState(false);
  const [apiaryInitialAction, setApiaryInitialAction] = useState<'observe' | 'harvest' | null>(null);
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsOpenBackup, setSettingsOpenBackup] = useState(false);
  const [showLivesModal, setShowLivesModal] = useState(false);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [dialogue, setDialogue] = useState<DialogueLine[] | null>(null);
  const [victorySummary, setVictorySummary] = useState<VictorySummary | null>(initialResume.victorySummary);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Validate content integrity once on mount (logs warning only if data corrupted)
  useEffect(() => {
    const issues = validateGameData();
    if (issues.length > 0) {
      console.warn('BIODEX data validation issues:', issues);
    }
    if (initialLoad.recoveredFromCorruption) {
      showToast('Sauvegarde corrompue détectée : une nouvelle partie propre a été initialisée.');
    }
  }, [initialLoad.recoveredFromCorruption, showToast]);

  // Apply sound & reduced motion settings and persist atomically on every state change
  useEffect(() => {
    sound.setEnabled(progress.settings.soundEnabled);
    document.documentElement.classList.toggle('reduced-motion', progress.settings.reducedMotion);
    const res = saveProgress(progress);
    if (!res.ok) {
      setStorageError(res.error ?? 'Impossible d’enregistrer dans le stockage local.');
    } else {
      setStorageError(null);
    }
  }, [progress]);

  // Mirror high-level game state to document.body.dataset.state for accessibility & testing
  useEffect(() => {
    if (inTitle) {
      document.body.dataset.state = 'title';
    } else if (isPaused) {
      document.body.dataset.state = 'paused';
    } else if (victorySummary || progress.activeAttempt?.board.status === 'out_of_moves') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [inTitle, isPaused, victorySummary, progress.activeAttempt?.board.status]);

  // Tick 1s clock when lives are regenerating
  useEffect(() => {
    if (progress.lives >= progress.maxLives) return;
    const id = window.setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      setProgress((prev) => syncLifeRegen(prev, currentNow));
    }, 1000);
    return () => window.clearInterval(id);
  }, [progress.lives, progress.maxLives]);

  // Keyboard shortcut: Escape or P toggles pause in level, or closes open modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (inTitle) return;
      if (e.key === 'Escape') {
        if (showSettings) setShowSettings(false);
        else if (showWorldMap) setShowWorldMap(false);
        else if (showBiodex) setShowBiodex(false);
        else if (showTasks) setShowTasks(false);
        else if (showApiary) setShowApiary(false);
        else if (showLevelSelect) setShowLevelSelect(false);
        else if (showLivesModal) setShowLivesModal(false);
        else if (customizingSlotId) setCustomizingSlotId(null);
        else if (sceneMode === 'board' && !victorySummary && progressRef.current.activeAttempt?.board.status === 'playing') {
          setIsPaused((p) => !p);
        }
      } else if ((e.key === 'p' || e.key === 'P') && sceneMode === 'board' && !victorySummary) {
        if (progressRef.current.activeAttempt?.board.status === 'playing') {
          setIsPaused((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    inTitle,
    sceneMode,
    showSettings,
    showWorldMap,
    showBiodex,
    showTasks,
    showApiary,
    showLevelSelect,
    showLivesModal,
    customizingSlotId,
    victorySummary,
  ]);

  // Create stable Phaser <-> React GameBridge initialized with the single authoritative initial scene
  const bridgeRef = useRef<GameBridge | null>(null);
  if (!bridgeRef.current) {
    bridgeRef.current = new GameBridge(
      initialResume.progress,
      {
        onSelectTaskPin: () => {},
        onSelectSpeciesObservation: () => {},
        onRequestCustomizeSlot: () => {},
        onOpenApiary: () => {},
        onShowToast: () => {},
        onBoardMoveResolved: () => {},
        onBoardAnimationBusyChange: () => {},
        onActiveToolConsumed: () => {},
      },
      initialResume.sceneMode,
    );
  }
  const bridge = bridgeRef.current;

  // Keep Phaser bridge synced with latest React callbacks
  useEffect(() => {
    bridge.setCallbacks({
      onSelectTaskPin: (taskId) => {
        setHighlightedTaskId(taskId);
        setShowTasks(true);
      },
      onSelectSpeciesObservation: (speciesId, observationId, isPendingObservation) => {
        if (!isPendingObservation) {
          setBiodexInitialSpecies(speciesId);
          setShowBiodex(true);
          return;
        }
        const alreadyKnown = Boolean(progressRef.current.discoveredSpecies[speciesId]);
        setPendingSpeciesCard({ speciesId, observationId, isNewSpecies: !alreadyKnown });
      },
      onRequestCustomizeSlot: (slotId) => {
        setCustomizingSlotId(slotId);
      },
      onOpenApiary: () => {
        setApiaryInitialAction(null);
        setShowApiary(true);
      },
      onShowToast: showToast,
      onBoardAnimationBusyChange: (busy) => setBoardBusy(busy),
      onActiveToolConsumed: () => setActiveTool(null),
      onBoardMoveResolved: (result: MoveResult, consumedTool?: ToolKind) => {
        setProgress((prev) => {
          const updated = updateActiveAttemptBoard(prev, result.state, consumedTool);
          if (result.state.status === 'won') {
            sound.victory();
            const claimed = claimLevelVictory(updated);
            setVictorySummary({
              levelId: updated.activeAttempt!.levelId,
              score: result.state.score,
              starsEarned: claimed.starsEarned,
              coinsEarned: claimed.coinsEarned,
              isFirstClear: claimed.isFirstClear,
            });
            return claimed.progress;
          }
          return updated;
        });
      },
    });
  }, [bridge, showToast]);

  // Sync progress changes into Phaser scenes
  useEffect(() => {
    bridge.syncProgress(progress);
  }, [bridge, progress]);

  // Pause Phaser canvas repainting while a full-screen overlay/modal is open
  const isModalCoveringCanvas =
    inTitle ||
    showTasks ||
    showBiodex ||
    showWorldMap ||
    showApiary ||
    showSettings ||
    showLevelSelect ||
    showLivesModal ||
    isPaused ||
    Boolean(victorySummary) ||
    Boolean(pendingSpeciesCard) ||
    progress.activeAttempt?.board.status === 'out_of_moves';

  useEffect(() => {
    bridge.setRenderSleeping(isModalCoveringCanvas);
  }, [bridge, isModalCoveringCanvas]);

  // Sync mode switches into Phaser
  const switchToMode = useCallback(
    (mode: 'garden' | 'board') => {
      setSceneMode(mode);
      setActiveTool(null);
      setIsPaused(false);
      bridge.setActiveTool(null);
      bridge.setMode(mode);
    },
    [bridge],
  );

  // Start button from Title Screen
  const handleStartFromTitle = useCallback(() => {
    sound.click();
    setInTitle(false);
    const active = document.activeElement as HTMLElement | null;
    active?.blur?.();

    // Show Lina's warm 1-sentence welcome once on a brand new save
    if (!progressRef.current.seenDialogues['intro'] && Object.keys(progressRef.current.completedTasks).length === 0) {
      setProgress((prev) => ({
        ...prev,
        seenDialogues: { ...prev.seenDialogues, intro: true },
      }));
      setDialogue(INTRO_DIALOGUE);
    }
  }, []);

  // Launch a Match-3 level
  const launchLevel = useCallback(
    (levelId: number) => {
      const level = getLevelById(levelId);
      const board = createBoardFromLevel(level);
      const res = startLevelAttempt(progressRef.current, levelId, board);
      if (res.error === 'no_lives') {
        setShowLivesModal(true);
        return;
      }
      sound.click();
      setVictorySummary(null);
      setShowTasks(false);
      setShowLevelSelect(false);
      setCustomizingSlotId(null);
      setDialogue(null);
      setProgress(res.progress);
      bridge.syncProgress(res.progress);
      switchToMode('board');
      bridge.loadBoard(board);
    },
    [bridge, switchToMode],
  );

  const handlePlayNextLevel = useCallback(() => {
    const nextId = getNextUncompletedLevelId(progressRef.current);
    launchLevel(nextId);
  }, [launchLevel]);

  // Complete a garden task atomically BEFORE playing celebration animation
  const handleCompleteTask = useCallback(
    (taskId: string) => {
      const tx = completeTaskTransaction(progressRef.current, taskId);
      if (!tx.ok || !tx.task) {
        if (tx.reason) showToast(tx.reason);
        return;
      }
      sound.taskComplete();
      setProgress(tx.progress);
      setShowTasks(false);
      setHighlightedTaskId(null);

      // Trigger Phaser camera pan, character gesture, and spring reveal
      bridge.playTaskCelebration(tx.task.id, tx.task.slotId);

      // Open variant picker if this slot has 3 customizable appearances
      const slot = GARDEN_SLOTS.find((s) => s.id === tx.task!.slotId);
      if (slot?.variants && slot.variants.length > 0) {
        setCustomizingSlotId(slot.id);
      }

      // Trigger short dialogue after reveal
      if (tx.task.dialogueAfter.length > 0) {
        setDialogue(tx.task.dialogueAfter);
      }

      if (tx.task.opensApiaryAction === 'observe') {
        window.setTimeout(() => {
          setApiaryInitialAction('observe');
          setShowApiary(true);
        }, 700);
      } else if (tx.task.opensApiaryAction === 'harvest') {
        window.setTimeout(() => {
          setApiaryInitialAction('harvest');
          setShowApiary(true);
        }, 700);
      }
    },
    [bridge, showToast],
  );

  const handleFocusSlot = useCallback(
    (slotId: string) => {
      sound.click();
      setShowTasks(false);
      bridge.focusSlot(slotId);
      const slot = GARDEN_SLOTS.find((s) => s.id === slotId);
      if (slot) {
        showToast(`Emplacement centré : ${slot.name}. Touche l’étoile dorée pour aménager.`);
      }
    },
    [bridge, showToast],
  );

  const handleSelectVariant = useCallback((slotId: string, variantId: string) => {
    sound.click();
    setProgress((prev) => setSlotVariant(prev, slotId, variantId));
  }, []);

  const handleConfirmSpeciesReveal = useCallback(() => {
    if (!pendingSpeciesCard) return;
    const { speciesId, observationId } = pendingSpeciesCard;
    setProgress((prev) => recordSpeciesObservation(prev, speciesId, observationId).progress);
  }, [pendingSpeciesCard]);

  // Level outcome actions
  const handleReturnFromVictory = useCallback(() => {
    sound.click();
    setVictorySummary(null);
    setProgress((prev) => clearCompletedAttempt(prev));
    switchToMode('garden');
  }, [switchToMode]);

  const handleBuyExtraMoves = useCallback(() => {
    const res = buyExtraMovesTransaction(progressRef.current);
    if (!res.ok) {
      if (res.reason) showToast(res.reason);
      return;
    }
    sound.bonus();
    setProgress(res.progress);
    bridge.loadBoard(res.progress.activeAttempt!.board);
    showToast('+5 coups ajoutés ! Bonne chance !');
  }, [bridge, showToast]);

  const handleAbandonOrConfirmDefeat = useCallback(
    (restartLevelId?: number) => {
      const fin = finalizeFailedOrAbandonedAttempt(progressRef.current);
      setProgress(fin.progress);
      setIsPaused(false);
      if (restartLevelId !== undefined) {
        const level = getLevelById(restartLevelId);
        const board = createBoardFromLevel(level);
        const startRes = startLevelAttempt(fin.progress, restartLevelId, board);
        if (startRes.error === 'no_lives') {
          switchToMode('garden');
          setShowLivesModal(true);
          return;
        }
        setProgress(startRes.progress);
        bridge.syncProgress(startRes.progress);
        bridge.loadBoard(board);
      } else {
        switchToMode('garden');
      }
    },
    [bridge, switchToMode],
  );

  // Tools
  const handleSelectShovel = useCallback(() => {
    if (boardBusy || progressRef.current.tools.shovel <= 0) return;
    sound.click();
    setActiveTool('shovel');
    bridge.setActiveTool('shovel');
  }, [boardBusy, bridge]);

  const handleCancelTool = useCallback(() => {
    setActiveTool(null);
    bridge.setActiveTool(null);
  }, [bridge]);

  const handleUseBreeze = useCallback(() => {
    if (boardBusy || progressRef.current.tools.breeze <= 0) return;
    setActiveTool(null);
    bridge.setActiveTool(null);
    bridge.triggerBreezeTool();
  }, [boardBusy, bridge]);

  // Apiary actions
  const handleMarkColonyObserved = useCallback(() => {
    setProgress((prev) => markColonyObserved(prev));
    showToast('Colonie observée : les abeilles rentrent chargées de pollen !');
  }, [showToast]);

  const handleCompleteHarvest = useCallback(
    (labelId: HoneyJar['labelId'], title: string) => {
      const res = completeHoneyHarvest(progressRef.current, 'first_harvest', labelId, title);
      setProgress(res.progress);
      if (res.created) {
        showToast('Ton premier pot de miel a rejoint l’étagère !');
        setDialogue(CHAPTER_COMPLETE_DIALOGUE);
      }
    },
    [showToast],
  );

  // Settings actions
  const handleRefillLivesDemo = useCallback(() => {
    sound.discover();
    setProgress((prev) => refillLivesDemo(prev));
    setShowLivesModal(false);
    showToast('Vies rechargées à 5/5 (mode démo).');
  }, [showToast]);

  const handleImportSave = useCallback(
    (jsonText: string) => {
      const res = importProgressJson(jsonText);
      if (!res.progress) return { ok: false, error: res.error };
      const resumed = resolveResumeState(res.progress);
      setProgress(resumed.progress);
      setVictorySummary(resumed.victorySummary);
      setCustomizingSlotId(null);
      setPendingSpeciesCard(null);
      setDialogue(null);
      setShowApiary(false);
      setShowTasks(false);
      setShowBiodex(false);
      bridge.setLastGardenFocus(null);
      bridge.syncProgress(resumed.progress);
      switchToMode(resumed.sceneMode);
      if (resumed.sceneMode === 'board' && resumed.progress.activeAttempt) {
        bridge.loadBoard(resumed.progress.activeAttempt.board);
      }
      return { ok: true };
    },
    [bridge, switchToMode],
  );

  const handleResetSave = useCallback(() => {
    const clearRes = clearSavedProgress();
    if (!clearRes.ok && clearRes.error) {
      setStorageError(clearRes.error);
    }
    const fresh = createInitialProgress();
    setProgress(fresh);
    setVictorySummary(null);
    setCustomizingSlotId(null);
    setDialogue(INTRO_DIALOGUE);
    setShowSettings(false);
    setSettingsOpenBackup(false);
    bridge.setLastGardenFocus(null);
    switchToMode('garden');
    showToast('Partie réinitialisée.');
  }, [bridge, switchToMode, showToast]);

  const activeAttempt = progress.activeAttempt;
  const activeLevel = activeAttempt ? getLevelById(activeAttempt.levelId) : null;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Persistent Phaser Canvas Layer (GardenScene & BoardScene) */}
      <PhaserHost bridge={bridge} />

      {/* Title Screen Awakening Overlay */}
      {inTitle && (
        <TitleScreen
          hasExistingSave={
            Boolean(progress.activeAttempt) ||
            Object.keys(progress.completedLevels).length > 0 ||
            Object.keys(progress.completedTasks).length > 0
          }
          onStart={handleStartFromTitle}
        />
      )}

      {/* Garden HUD */}
      {!inTitle && sceneMode === 'garden' && (
        <GardenHud
          progress={progress}
          now={now}
          onPlayNextLevel={handlePlayNextLevel}
          onOpenLevelSelect={() => {
            sound.click();
            setShowLevelSelect(true);
          }}
          onOpenTasks={() => {
            sound.click();
            setHighlightedTaskId(null);
            setShowTasks(true);
          }}
          onOpenBiodex={() => {
            sound.click();
            setBiodexInitialSpecies(null);
            setShowBiodex(true);
          }}
          onOpenApiary={() => {
            sound.click();
            setApiaryInitialAction(null);
            setShowApiary(true);
          }}
          onOpenWorldMap={() => {
            sound.click();
            setShowWorldMap(true);
          }}
          onOpenSettings={() => {
            sound.click();
            setSettingsOpenBackup(false);
            setShowSettings(true);
          }}
          onOpenLivesHelp={() => {
            sound.click();
            setShowLivesModal(true);
          }}
        />
      )}

      {/* Match-3 Puzzle HUD */}
      {!inTitle && sceneMode === 'board' && activeAttempt && activeLevel && (
        <LevelHud
          level={activeLevel}
          board={activeAttempt.board}
          tools={progress.tools}
          activeTool={activeTool}
          busy={boardBusy}
          onSelectShovel={handleSelectShovel}
          onUseBreeze={handleUseBreeze}
          onCancelTool={handleCancelTool}
          onPause={() => {
            sound.click();
            setIsPaused(true);
          }}
        />
      )}

      {/* Floating Variant Appearance Picker Bar */}
      {!inTitle && sceneMode === 'garden' && customizingSlotId && !showTasks && !showBiodex && !showApiary && (
        <VariantPickerBar
          slotId={customizingSlotId}
          currentVariantId={progress.slotVariants[customizingSlotId] ?? ''}
          onSelectVariant={handleSelectVariant}
          onClose={() => setCustomizingSlotId(null)}
        />
      )}

      {/* Character Dialogue Overlay (only when no blocking full modal is open) */}
      {!inTitle &&
        sceneMode === 'garden' &&
        dialogue &&
        !customizingSlotId &&
        !showTasks &&
        !showBiodex &&
        !showApiary &&
        !pendingSpeciesCard && (
          <DialogueOverlay lines={dialogue} onDone={() => setDialogue(null)} />
        )}

      {/* Modals */}
      {showTasks && (
        <TasksModal
          progress={progress}
          highlightedTaskId={highlightedTaskId}
          onFocusSlot={handleFocusSlot}
          onCompleteTask={handleCompleteTask}
          onGoPlayLevel={handlePlayNextLevel}
          onOpenApiary={() => {
            setShowTasks(false);
            setApiaryInitialAction(
              progress.completedTasks['A05'] && !progress.apiary.harvestCompleted ? 'harvest' : null,
            );
            setShowApiary(true);
          }}
          onClose={() => setShowTasks(false)}
        />
      )}

      {showBiodex && (
        <BiodexModal
          progress={progress}
          initialSpeciesId={biodexInitialSpecies}
          onClose={() => setShowBiodex(false)}
        />
      )}

      {pendingSpeciesCard && (
        <SpeciesCardModal
          speciesId={pendingSpeciesCard.speciesId}
          observationId={pendingSpeciesCard.observationId}
          isNewSpecies={pendingSpeciesCard.isNewSpecies}
          onConfirmReveal={handleConfirmSpeciesReveal}
          onOpenInBiodex={(spId) => {
            setPendingSpeciesCard(null);
            setBiodexInitialSpecies(spId);
            setShowBiodex(true);
          }}
          onClose={() => setPendingSpeciesCard(null)}
        />
      )}

      {showApiary && (
        <ApiaryModal
          progress={progress}
          initialAction={apiaryInitialAction}
          onMarkObserved={handleMarkColonyObserved}
          onCompleteHarvest={handleCompleteHarvest}
          onClose={() => {
            setShowApiary(false);
            setApiaryInitialAction(null);
          }}
        />
      )}

      {showWorldMap && (
        <WorldMapModal
          tasksDone={Object.keys(progress.completedTasks).length}
          speciesDone={getDiscoveredSpeciesCount(progress)}
          onClose={() => setShowWorldMap(false)}
        />
      )}

      {showLevelSelect && (
        <LevelSelectModal
          progress={progress}
          onSelectLevel={launchLevel}
          onClose={() => setShowLevelSelect(false)}
        />
      )}

      {showLivesModal && (
        <LivesModal
          progress={progress}
          onRefillDemo={handleRefillLivesDemo}
          onClose={() => setShowLivesModal(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          progress={progress}
          initialShowBackup={settingsOpenBackup}
          storageError={storageError}
          onToggleSound={() =>
            setProgress((p) => ({ ...p, settings: { ...p.settings, soundEnabled: !p.settings.soundEnabled } }))
          }
          onToggleReducedMotion={() =>
            setProgress((p) => ({ ...p, settings: { ...p.settings, reducedMotion: !p.settings.reducedMotion } }))
          }
          onRefillLivesDemo={handleRefillLivesDemo}
          onImportSave={handleImportSave}
          onResetSave={handleResetSave}
          onClose={() => {
            setShowSettings(false);
            setSettingsOpenBackup(false);
          }}
        />
      )}

      {/* Match-3 Outcome Modals */}
      {sceneMode === 'board' && isPaused && activeAttempt && activeLevel && (
        <PauseModal
          level={activeLevel}
          hadValidMove={activeAttempt.board.hadValidMove}
          onResume={() => setIsPaused(false)}
          onRestart={() => handleAbandonOrConfirmDefeat(activeLevel.id)}
          onReturnGarden={() => handleAbandonOrConfirmDefeat()}
        />
      )}

      {sceneMode === 'board' && victorySummary && (
        <VictoryModal
          level={getLevelById(victorySummary.levelId)}
          score={victorySummary.score}
          starsEarned={victorySummary.starsEarned}
          coinsEarned={victorySummary.coinsEarned}
          isFirstClear={victorySummary.isFirstClear}
          hasTaskReady={hasAffordableTask(progress)}
          onReturnGarden={handleReturnFromVictory}
          onPlayNext={() => launchLevel(Math.min(LEVELS.length, victorySummary.levelId + 1))}
          hasNextLevel={victorySummary.levelId < LEVELS.length}
        />
      )}

      {sceneMode === 'board' &&
        !victorySummary &&
        activeAttempt &&
        activeAttempt.board.status === 'out_of_moves' && (
          <OutOfMovesModal
            board={activeAttempt.board}
            coins={progress.coins}
            onBuyExtraMoves={handleBuyExtraMoves}
            onRestart={() => handleAbandonOrConfirmDefeat(activeAttempt.levelId)}
            onReturnGarden={() => handleAbandonOrConfirmDefeat()}
          />
        )}

      {/* Storage persistence warning banner (never lose in-memory progress silently) */}
      {!inTitle && storageError && !showSettings && (
        <div
          role="alert"
          data-testid="storage-error-banner"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md px-3.5 py-2.5 rounded-2xl bg-[#6B2114]/95 border-2 border-[#F4BB42] text-[#FFF7E4] text-xs font-bold shadow-xl flex items-center justify-between gap-2.5"
        >
          <span className="leading-snug">{storageError}</span>
          <button
            type="button"
            onClick={() => {
              setSettingsOpenBackup(true);
              setShowSettings(true);
            }}
            className="shrink-0 btn-game-gold px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
          >
            Exporter ma sauvegarde
          </button>
        </div>
      )}

      {/* Quiet top-center toast banner */}
      {toast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#2D241B]/92 border-2 border-[#F4BB42] text-[#FFF7E4] text-xs sm:text-sm font-bold shadow-xl max-w-[90vw] text-center pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
