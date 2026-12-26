import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buyExtraMovesTransaction,
  claimLevelVictory,
  clearCompletedAttempt,
  completeHoneyHarvest,
  completeTaskTransaction,
  createInitialProgress,
  finalizeFailedOrAbandonedAttempt,
  getAvailableTasks,
  getDiscoveredSpeciesCount,
  getNextUncompletedLevelId,
  getPostVictoryRecommendation,
  markColonyObserved,
  msUntilNextLife,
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
import { BoardState, DialogueLine, GameProgress, HoneyJar, MoveResult, ToolKind } from './core/types';
import { getLevelById } from './data/levels';
import { CHAPTER_COMPLETE_DIALOGUE, GARDEN_SLOTS, TASKS } from './data/world';
import { clearSavedProgress, importProgressJson, loadProgress, saveProgress } from './persistence/storage';
import { BoardSelectionInfo, BoardViewportRect, GameBridge, PresentedHudSnapshot } from './game/bridge';
import { PhaserHost } from './game/PhaserHost';
import { sound } from './game/sound';
import { haptics } from './game/haptics';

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

const EMPTY_SELECTION: BoardSelectionInfo = {
  selected: null,
  cursor: null,
  selectedBonusKind: null,
  sphereDominantColor: null,
  canActivateSelectedBonus: false,
  previewCellCount: 0,
};

function hudSnapshotFromBoard(board: BoardState): PresentedHudSnapshot {
  return {
    movesLeft: board.movesLeft,
    goals: board.goals.map((g) => ({ ...g })),
    rainbowCharge: board.rainbowCharge,
    rainbowCapacity: board.rainbowCapacity,
    score: board.score,
  };
}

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
  const [sceneVeilKey, setSceneVeilKey] = useState(0);
  const [activeTool, setActiveTool] = useState<ToolKind | null>(null);
  const [breezeConfirmOpen, setBreezeConfirmOpen] = useState(false);
  const [boardBusy, setBoardBusy] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Decoupled visual presentation state for Match-3 HUD
  const [presentedHud, setPresentedHud] = useState<PresentedHudSnapshot | null>(() =>
    initialResume.progress.activeAttempt ? hudSnapshotFromBoard(initialResume.progress.activeAttempt.board) : null,
  );
  const [selectionInfo, setSelectionInfo] = useState<BoardSelectionInfo>(EMPTY_SELECTION);
  const [introDismissed, setIntroDismissed] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const pendingVictoryRef = useRef<VictorySummary | null>(null);

  // Task continuity target (remembered when player launches a level from TasksModal)
  const [targetTaskId, setTargetTaskId] = useState<string | null>(null);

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

  // Validate content integrity once on mount
  useEffect(() => {
    const issues = validateGameData();
    if (issues.length > 0) {
      console.warn('BIODEX data validation issues:', issues);
    }
    if (initialLoad.recoveredFromCorruption) {
      showToast('Sauvegarde corrompue détectée : une nouvelle partie propre a été initialisée.');
    }
  }, [initialLoad.recoveredFromCorruption, showToast]);

  // Apply audio, haptics & reduced motion settings and persist atomically
  useEffect(() => {
    sound.setEnabled(progress.settings.soundEnabled);
    haptics.setEnabled(progress.settings.hapticsEnabled);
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
    } else if (
      victorySummary ||
      (!boardBusy && progress.activeAttempt?.board.status === 'out_of_moves')
    ) {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [inTitle, isPaused, victorySummary, boardBusy, progress.activeAttempt?.board.status]);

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
        onBoardMoveAccepted: () => {},
        onBoardPresentationStep: () => {},
        onBoardPresentationComplete: () => {},
        onBoardAnimationBusyChange: () => {},
        onActiveToolConsumed: () => {},
        onBoardSelectionChange: () => {},
        onBoardFirstGesture: () => {},
        onBoardLiveAnnouncement: () => {},
        onRequestPause: () => {},
      },
      initialResume.sceneMode,
    );
  }
  const bridge = bridgeRef.current;

  const requestPause = useCallback(() => {
    if (sceneMode !== 'board') return;
    if (victorySummary || progressRef.current.activeAttempt?.board.status !== 'playing') return;
    sound.click();
    setBreezeConfirmOpen(false);
    setActiveTool(null);
    bridge.setActiveTool(null);
    bridge.fastForwardPresentation();
    setIsPaused(true);
  }, [bridge, sceneMode, victorySummary]);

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
      onActiveToolConsumed: () => {
        setActiveTool(null);
        bridge.setActiveTool(null);
      },
      onBoardSelectionChange: (info) => setSelectionInfo(info),
      onBoardFirstGesture: () => setIntroDismissed(true),
      onBoardLiveAnnouncement: (text) => setLiveAnnouncement(text),
      onRequestPause: requestPause,
      // 1. Atomic authoritative commit IMMEDIATELY upon move acceptance (reload-safe!)
      onBoardMoveAccepted: (result: MoveResult, consumedTool?: ToolKind) => {
        setBreezeConfirmOpen(false);
        // Moves counter updates immediately on acceptance; goals & Floraison track each wave
        setPresentedHud((prev) =>
          prev
            ? { ...prev, movesLeft: result.state.movesLeft }
            : hudSnapshotFromBoard(result.state),
        );

        setProgress((prev) => {
          const updated = updateActiveAttemptBoard(prev, result.state, consumedTool);
          if (result.state.status === 'won') {
            const claimed = claimLevelVictory(updated);
            pendingVictoryRef.current = {
              levelId: updated.activeAttempt!.levelId,
              score: result.state.score,
              starsEarned: claimed.starsEarned,
              coinsEarned: claimed.coinsEarned,
              isFirstClear: claimed.isFirstClear,
            };
            return claimed.progress;
          }
          return updated;
        });
      },
      // 2. Wave-by-wave HUD presentation progression
      onBoardPresentationStep: (snapshot) => {
        setPresentedHud(snapshot);
      },
      // 3. Presentation settled -> reveal Victory modal now (no arbitrary delay!)
      onBoardPresentationComplete: (result: MoveResult) => {
        setPresentedHud(hudSnapshotFromBoard(result.state));
        if (result.state.status === 'won' && pendingVictoryRef.current) {
          sound.victory();
          haptics.victory();
          setVictorySummary(pendingVictoryRef.current);
          pendingVictoryRef.current = null;
        }
      },
    });
  }, [bridge, requestPause, showToast]);

  // Sync progress changes into Phaser scenes
  useEffect(() => {
    bridge.syncProgress(progress);
  }, [bridge, progress]);

  // Modal coverage determines BOTH Phaser sleep/input blocking AND background DOM `inert`
  const showOutOfMovesModal =
    !inTitle &&
    sceneMode === 'board' &&
    !victorySummary &&
    !boardBusy &&
    progress.activeAttempt?.board.status === 'out_of_moves';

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
    Boolean(showOutOfMovesModal);

  useEffect(() => {
    bridge.setInputBlocked(isModalCoveringCanvas);
    bridge.setRenderSleeping(isModalCoveringCanvas);
  }, [bridge, isModalCoveringCanvas]);

  // Global keyboard shortcut for Pause ('p'/'P') and Escape when no dialog handles it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (inTitle || isModalCoveringCanvas) return;
      if (e.key === 'Escape') {
        if (customizingSlotId) {
          setCustomizingSlotId(null);
        } else if (sceneMode === 'board') {
          if (breezeConfirmOpen) {
            setBreezeConfirmOpen(false);
          } else if (activeTool) {
            setActiveTool(null);
            bridge.setActiveTool(null);
          } else if (selectionInfo.selected) {
            bridge.clearBoardSelection();
          } else {
            requestPause();
          }
        }
      } else if ((e.key === 'p' || e.key === 'P') && sceneMode === 'board') {
        requestPause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    inTitle,
    isModalCoveringCanvas,
    customizingSlotId,
    sceneMode,
    breezeConfirmOpen,
    activeTool,
    selectionInfo.selected,
    bridge,
    requestPause,
  ]);

  // Sync mode switches into Phaser with a brief warm sunlit crossfade veil
  const switchToMode = useCallback(
    (mode: 'garden' | 'board') => {
      if (!progressRef.current.settings.reducedMotion) {
        setSceneVeilKey((k) => k + 1);
      }
      setSceneMode(mode);
      setActiveTool(null);
      setBreezeConfirmOpen(false);
      setIsPaused(false);
      setSelectionInfo(EMPTY_SELECTION);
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
    (levelId: number, explicitTargetTaskId?: string | null) => {
      const level = getLevelById(levelId);
      const board = createBoardFromLevel(level);
      const res = startLevelAttempt(progressRef.current, levelId, board);
      if (res.error === 'no_lives') {
        setShowLivesModal(true);
        return;
      }
      sound.click();
      pendingVictoryRef.current = null;
      setVictorySummary(null);
      setShowTasks(false);
      setShowLevelSelect(false);
      setCustomizingSlotId(null);
      setDialogue(null);
      setIntroDismissed(false);
      setLiveAnnouncement('');
      if (explicitTargetTaskId !== undefined) {
        setTargetTaskId(explicitTargetTaskId);
      }
      setPresentedHud(hudSnapshotFromBoard(board));
      setProgress(res.progress);
      bridge.syncProgress(res.progress);
      switchToMode('board');
      bridge.loadBoard(board);
    },
    [bridge, switchToMode],
  );

  const handlePlayNextLevel = useCallback(() => {
    const nextId = getNextUncompletedLevelId(progressRef.current);
    launchLevel(nextId, null);
  }, [launchLevel]);

  const handlePlayForTask = useCallback(
    (taskId: string) => {
      const nextId = getNextUncompletedLevelId(progressRef.current);
      launchLevel(nextId, taskId);
    },
    [launchLevel],
  );

  // Complete a garden task atomically BEFORE playing celebration animation
  const handleCompleteTask = useCallback(
    (taskId: string, chosenVariantId?: string) => {
      const tx = completeTaskTransaction(progressRef.current, taskId, chosenVariantId);
      if (!tx.ok || !tx.task) {
        if (tx.reason) showToast(tx.reason);
        return;
      }
      sound.taskComplete();
      setProgress(tx.progress);
      setShowTasks(false);
      setHighlightedTaskId(null);
      setTargetTaskId((prev) => (prev === taskId ? null : prev));

      bridge.playTaskCelebration(tx.task.id, tx.task.slotId);

      const slot = GARDEN_SLOTS.find((s) => s.id === tx.task!.slotId);
      if (!chosenVariantId && slot?.variants && slot.variants.length > 0) {
        setCustomizingSlotId(slot.id);
      }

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
  const finishVictoryAndReturn = useCallback(
    (openTasksTaskId?: string | null, openHarvest = false) => {
      sound.click();
      pendingVictoryRef.current = null;
      setVictorySummary(null);
      setProgress((prev) => clearCompletedAttempt(prev));
      switchToMode('garden');
      if (openHarvest) {
        setApiaryInitialAction('harvest');
        setShowApiary(true);
      } else if (openTasksTaskId !== undefined) {
        setHighlightedTaskId(openTasksTaskId);
        setShowTasks(true);
      }
    },
    [switchToMode],
  );

  const handleBuyExtraMoves = useCallback(() => {
    const res = buyExtraMovesTransaction(progressRef.current);
    if (!res.ok) {
      if (res.reason) showToast(res.reason);
      return;
    }
    sound.bonus();
    const continuedBoard = res.progress.activeAttempt!.board;
    setProgress(res.progress);
    setPresentedHud(hudSnapshotFromBoard(continuedBoard));
    bridge.loadBoard(continuedBoard);
    showToast('+5 coups ajoutés ! Bonne chance !');
  }, [bridge, showToast]);

  const handleAbandonOrConfirmDefeat = useCallback(
    (restartLevelId?: number) => {
      pendingVictoryRef.current = null;
      const fin = finalizeFailedOrAbandonedAttempt(progressRef.current);
      setProgress(fin.progress);
      setIsPaused(false);
      setBreezeConfirmOpen(false);
      setActiveTool(null);
      bridge.setActiveTool(null);

      if (restartLevelId !== undefined) {
        const level = getLevelById(restartLevelId);
        const board = createBoardFromLevel(level);
        const startRes = startLevelAttempt(fin.progress, restartLevelId, board);
        if (startRes.error === 'no_lives') {
          switchToMode('garden');
          setShowLivesModal(true);
          return;
        }
        setIntroDismissed(false);
        setPresentedHud(hudSnapshotFromBoard(board));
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
  const handleToggleShovel = useCallback(() => {
    if (boardBusy || progressRef.current.tools.shovel <= 0) return;
    sound.click();
    setBreezeConfirmOpen(false);
    setActiveTool((prev) => {
      const next = prev === 'shovel' ? null : 'shovel';
      bridge.setActiveTool(next);
      return next;
    });
  }, [boardBusy, bridge]);

  const handleCancelShovel = useCallback(() => {
    sound.click();
    setActiveTool(null);
    bridge.setActiveTool(null);
  }, [bridge]);

  const handleRequestBreezeConfirm = useCallback(() => {
    if (boardBusy || progressRef.current.tools.breeze <= 0) return;
    sound.click();
    setActiveTool(null);
    bridge.setActiveTool(null);
    setBreezeConfirmOpen(true);
  }, [boardBusy, bridge]);

  const handleConfirmBreeze = useCallback(() => {
    if (boardBusy || progressRef.current.tools.breeze <= 0) return;
    setBreezeConfirmOpen(false);
    setActiveTool(null);
    bridge.setActiveTool(null);
    bridge.triggerBreezeTool();
  }, [boardBusy, bridge]);

  const handleBoardViewportChange = useCallback(
    (rect: BoardViewportRect) => {
      bridge.setBoardViewportRect(rect);
    },
    [bridge],
  );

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
  const handleToggleSound = useCallback(
    () => setProgress((p) => ({ ...p, settings: { ...p.settings, soundEnabled: !p.settings.soundEnabled } })),
    [],
  );
  const handleToggleReducedMotion = useCallback(
    () => setProgress((p) => ({ ...p, settings: { ...p.settings, reducedMotion: !p.settings.reducedMotion } })),
    [],
  );
  const handleToggleControlMode = useCallback(
    () =>
      setProgress((p) => ({
        ...p,
        settings: {
          ...p.settings,
          controlMode: p.settings.controlMode === 'quick' ? 'tap_select' : 'quick',
        },
      })),
    [],
  );
  const handleToggleAutoHints = useCallback(
    () =>
      setProgress((p) => ({
        ...p,
        settings: { ...p.settings, autoHintsEnabled: !p.settings.autoHintsEnabled },
      })),
    [],
  );
  const handleToggleHaptics = useCallback(
    () =>
      setProgress((p) => ({
        ...p,
        settings: { ...p.settings, hapticsEnabled: !p.settings.hapticsEnabled },
      })),
    [],
  );
  const handleToggleLowGraphics = useCallback(
    () =>
      setProgress((p) => ({
        ...p,
        settings: { ...p.settings, lowGraphicsQuality: !p.settings.lowGraphicsQuality },
      })),
    [],
  );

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
      pendingVictoryRef.current = null;
      setProgress(resumed.progress);
      setVictorySummary(resumed.victorySummary);
      setPresentedHud(
        resumed.progress.activeAttempt ? hudSnapshotFromBoard(resumed.progress.activeAttempt.board) : null,
      );
      setCustomizingSlotId(null);
      setPendingSpeciesCard(null);
      setDialogue(null);
      setShowApiary(false);
      setShowTasks(false);
      setShowBiodex(false);
      setTargetTaskId(null);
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
    pendingVictoryRef.current = null;
    setProgress(fresh);
    setVictorySummary(null);
    setPresentedHud(null);
    setCustomizingSlotId(null);
    setTargetTaskId(null);
    setDialogue(INTRO_DIALOGUE);
    setShowSettings(false);
    setSettingsOpenBackup(false);
    bridge.setLastGardenFocus(null);
    switchToMode('garden');
    showToast('Partie réinitialisée.');
  }, [bridge, switchToMode, showToast]);

  const activeAttempt = progress.activeAttempt;
  const activeLevel = activeAttempt ? getLevelById(activeAttempt.levelId) : null;
  const activePresentedHud =
    presentedHud ?? (activeAttempt ? hudSnapshotFromBoard(activeAttempt.board) : null);

  const activeTargetTaskTitle = useMemo(() => {
    if (!targetTaskId || progress.completedTasks[targetTaskId]) return null;
    return TASKS.find((t) => t.id === targetTaskId)?.title ?? null;
  }, [progress.completedTasks, targetTaskId]);

  const nextGardenTask = useMemo(() => {
    const available = getAvailableTasks(progress);
    if (targetTaskId && !progress.completedTasks[targetTaskId]) {
      const targeted = available.find((t) => t.id === targetTaskId);
      if (targeted) return targeted;
    }
    return available[0] ?? null;
  }, [progress, targetTaskId]);

  const victoryRecommendation = useMemo(() => {
    if (!victorySummary) return null;
    return getPostVictoryRecommendation(progress, victorySummary.levelId, targetTaskId);
  }, [progress, targetTaskId, victorySummary]);

  const handleVictoryPrimary = useCallback(() => {
    if (!victoryRecommendation) return;
    if (victoryRecommendation.kind === 'target_task') {
      finishVictoryAndReturn(victoryRecommendation.targetTask?.id ?? null);
    } else if (victoryRecommendation.kind === 'any_task') {
      finishVictoryAndReturn(null);
    } else if (victoryRecommendation.kind === 'harvest') {
      finishVictoryAndReturn(undefined, true);
    } else if (victoryRecommendation.kind === 'next_level' && victoryRecommendation.nextLevelId !== null) {
      launchLevel(victoryRecommendation.nextLevelId);
    } else {
      finishVictoryAndReturn();
    }
  }, [finishVictoryAndReturn, launchLevel, victoryRecommendation]);

  const handleVictorySecondary = useCallback(() => {
    if (!victoryRecommendation) return;
    if (victoryRecommendation.secondaryAction === 'next_level' && victoryRecommendation.nextLevelId !== null) {
      launchLevel(victoryRecommendation.nextLevelId);
    } else if (victoryRecommendation.secondaryAction === 'level_select') {
      finishVictoryAndReturn();
      setShowLevelSelect(true);
    } else if (victoryRecommendation.secondaryAction === 'tasks') {
      finishVictoryAndReturn(targetTaskId);
    } else {
      finishVictoryAndReturn();
    }
  }, [finishVictoryAndReturn, launchLevel, targetTaskId, victoryRecommendation]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Underlying live game shell — marked inert whenever any modal is open so Tab never escapes! */}
      <div
        className="relative w-full h-full overflow-hidden"
        inert={isModalCoveringCanvas ? true : undefined}
        aria-hidden={isModalCoveringCanvas || undefined}
      >
        <PhaserHost bridge={bridge} />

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
            onFocusZone={(zoneId) => {
              sound.click();
              bridge.focusZone(zoneId);
            }}
            onAdjustZoom={(delta) => {
              sound.click();
              bridge.adjustGardenZoom(delta);
            }}
          />
        )}

        {/* Match-3 Puzzle HUD */}
        {!inTitle && sceneMode === 'board' && activeAttempt && activeLevel && activePresentedHud && (
          <LevelHud
            level={activeLevel}
            board={activeAttempt.board}
            presentedHud={activePresentedHud}
            isReplay={Boolean(progress.completedLevels[activeLevel.id])}
            targetTaskTitle={activeTargetTaskTitle}
            shovelCount={progress.tools.shovel}
            breezeCount={progress.tools.breeze}
            activeTool={activeTool}
            breezeConfirmOpen={breezeConfirmOpen}
            isBusy={boardBusy}
            inputBlocked={isModalCoveringCanvas}
            selectionInfo={selectionInfo}
            introDismissed={introDismissed}
            liveAnnouncement={liveAnnouncement}
            onDismissIntro={() => setIntroDismissed(true)}
            onPause={requestPause}
            onToggleShovel={handleToggleShovel}
            onCancelShovel={handleCancelShovel}
            onRequestBreezeConfirm={handleRequestBreezeConfirm}
            onConfirmBreeze={handleConfirmBreeze}
            onCancelBreeze={() => setBreezeConfirmOpen(false)}
            onActivateSelectedBonus={() => bridge.activateSelectedBonus()}
            onClearSelection={() => bridge.clearBoardSelection()}
            onBoardViewportChange={handleBoardViewportChange}
            onCursorChange={(coord) => bridge.setBoardCursor(coord)}
            onActivateCursorCell={(coord) => bridge.activateBoardCursorCell(coord)}
            onGridEscape={() => {
              if (breezeConfirmOpen) setBreezeConfirmOpen(false);
              else if (activeTool) handleCancelShovel();
              else if (selectionInfo.selected) bridge.clearBoardSelection();
              else requestPause();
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

        {/* Character Dialogue Overlay */}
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
      </div>

      {/* Brief warm sunlit crossfade veil on Garden <-> Match-3 switch */}
      {sceneVeilKey > 0 && !progress.settings.reducedMotion && (
        <div
          key={`veil-${sceneVeilKey}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-[#FFF5D6] animate-scene-veil"
        />
      )}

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

      {/* Modals (outside inert wrapper so keyboard focus stays strictly trapped inside!) */}
      {showTasks && (
        <TasksModal
          progress={progress}
          highlightedTaskId={highlightedTaskId}
          onFocusSlot={handleFocusSlot}
          onCompleteTask={handleCompleteTask}
          onGoPlayLevel={handlePlayForTask}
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
          onFocusSpeciesInGarden={(spId) => {
            sound.click();
            setShowBiodex(false);
            bridge.focusSpecies(spId);
          }}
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
          onFocusInGarden={(spId) => {
            sound.click();
            setPendingSpeciesCard(null);
            bridge.focusSpecies(spId);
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
          onSelectLevel={(id) => launchLevel(id, null)}
          onClose={() => setShowLevelSelect(false)}
        />
      )}

      {showLivesModal && (
        <LivesModal
          progress={progress}
          now={now}
          onRefillDemo={handleRefillLivesDemo}
          onClose={() => setShowLivesModal(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          progress={progress}
          initialShowBackup={settingsOpenBackup}
          storageError={storageError}
          onToggleSound={handleToggleSound}
          onToggleReducedMotion={handleToggleReducedMotion}
          onToggleControlMode={handleToggleControlMode}
          onToggleAutoHints={handleToggleAutoHints}
          onToggleHaptics={handleToggleHaptics}
          onToggleLowGraphics={handleToggleLowGraphics}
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
      {!inTitle && sceneMode === 'board' && isPaused && activeAttempt && activeLevel && (
        <PauseModal
          level={activeLevel}
          hadValidMove={activeAttempt.board.hadValidMove}
          soundEnabled={progress.settings.soundEnabled}
          controlMode={progress.settings.controlMode}
          autoHintsEnabled={progress.settings.autoHintsEnabled}
          onToggleSound={handleToggleSound}
          onToggleControlMode={handleToggleControlMode}
          onToggleAutoHints={handleToggleAutoHints}
          onResume={() => setIsPaused(false)}
          onRestart={() => handleAbandonOrConfirmDefeat(activeLevel.id)}
          onReturnGarden={() => handleAbandonOrConfirmDefeat()}
        />
      )}

      {!inTitle && sceneMode === 'board' && victorySummary && victoryRecommendation && (
        <VictoryModal
          level={getLevelById(victorySummary.levelId)}
          score={victorySummary.score}
          starsEarned={victorySummary.starsEarned}
          coinsEarned={victorySummary.coinsEarned}
          isFirstClear={victorySummary.isFirstClear}
          starsTotal={progress.stars}
          nextTaskTitle={nextGardenTask?.title ?? null}
          nextTaskStarCost={nextGardenTask?.starCost ?? null}
          recommendation={victoryRecommendation}
          onPrimaryAction={handleVictoryPrimary}
          onSecondaryAction={handleVictorySecondary}
        />
      )}

      {showOutOfMovesModal && activeAttempt && (
        <OutOfMovesModal
          board={activeAttempt.board}
          coins={progress.coins}
          lives={progress.lives}
          nextLifeMs={msUntilNextLife(progress, now)}
          onBuyExtraMoves={handleBuyExtraMoves}
          onRestart={() => handleAbandonOrConfirmDefeat(activeAttempt.levelId)}
          onReturnGarden={() => handleAbandonOrConfirmDefeat()}
          onRefillLivesDemo={handleRefillLivesDemo}
        />
      )}

      {/* Storage persistence warning banner (always reachable even over Pause / Victory / OutOfMoves!) */}
      {!inTitle && storageError && !showSettings && (
        <div
          role="alert"
          data-testid="storage-error-banner"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-[92vw] max-w-md px-3.5 py-2.5 rounded-2xl bg-[#6B2114] border-2 border-[#F4BB42] text-[#FFF7E4] text-xs font-bold shadow-xl flex items-center justify-between gap-2.5"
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
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[55] px-4 py-2 rounded-2xl bg-[#2D241B]/95 border-2 border-[#F4BB42] text-[#FFF7E4] text-xs sm:text-sm font-bold shadow-xl max-w-[90vw] text-center pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
