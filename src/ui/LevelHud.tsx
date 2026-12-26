import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Sparkles, X } from 'lucide-react';
import { BoardState, BonusKind, CellCoord, GoalProgress, LevelDefinition, PieceColor, ToolKind } from '../core/types';
import { BoardSelectionInfo, BoardViewportRect, PresentedHudSnapshot } from '../game/bridge';
import {
  BonusKindIcon,
  BreezeIcon,
  PieceOrGoalIcon,
  RainbowFlowerIcon,
  ShovelIcon,
} from '../assets/uiIcons';
import { AccessibleBoardGrid } from './AccessibleBoardGrid';

interface LevelHudProps {
  level: LevelDefinition;
  board: BoardState;
  presentedHud: PresentedHudSnapshot;
  isReplay: boolean;
  targetTaskTitle?: string | null;
  shovelCount: number;
  breezeCount: number;
  activeTool: ToolKind | null;
  breezeConfirmOpen: boolean;
  isBusy: boolean;
  inputBlocked: boolean;
  selectionInfo: BoardSelectionInfo;
  introDismissed: boolean;
  liveAnnouncement: string;
  onDismissIntro: () => void;
  onPause: () => void;
  onToggleShovel: () => void;
  onCancelShovel: () => void;
  onRequestBreezeConfirm: () => void;
  onConfirmBreeze: () => void;
  onCancelBreeze: () => void;
  onActivateSelectedBonus: () => void;
  onClearSelection: () => void;
  onBoardViewportChange: (rect: BoardViewportRect) => void;
  onCursorChange: (coord: CellCoord | null) => void;
  onActivateCursorCell: (coord: CellCoord) => void;
  onGridEscape: () => void;
}

const BONUS_LABELS: Record<BonusKind, string> = {
  eclat: 'Éclat',
  bourrasque: 'Bourrasque',
  tourbillon: 'Tourbillon',
  tempete: 'Tempête',
  sphere: 'Sphère',
};

const COLOR_LABELS: Record<PieceColor, string> = {
  leaf: 'feuilles',
  berry: 'baies',
  drop: 'gouttes',
  flower: 'fleurs',
  seed: 'graines',
};

function getCompactGoalLabel(goal: GoalProgress): string {
  const remaining = Math.max(0, goal.target - goal.current);
  return `${remaining}`;
}

export function LevelHud({
  level,
  board,
  presentedHud,
  isReplay,
  targetTaskTitle,
  shovelCount,
  breezeCount,
  activeTool,
  breezeConfirmOpen,
  isBusy,
  inputBlocked,
  selectionInfo,
  introDismissed,
  liveAnnouncement,
  onDismissIntro,
  onPause,
  onToggleShovel,
  onCancelShovel,
  onRequestBreezeConfirm,
  onConfirmBreeze,
  onCancelBreeze,
  onActivateSelectedBonus,
  onClearSelection,
  onBoardViewportChange,
  onCursorChange,
  onActivateCursorCell,
  onGridEscape,
}: LevelHudProps) {
  const boardSlotRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));
  const [emptyStockHint, setEmptyStockHint] = useState<string | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isShortLandscape = viewport.h < 500 && viewport.w > viewport.h;
  const hasExits = board.cells[board.rows - 1]?.some((c) => c.isExit) ?? false;
  const exitSpace = hasExits ? 22 : 0;

  // Deterministic board slot dimensions (depends ONLY on viewport & board size — zero vertical jump on HUD state changes!)
  const maxTile = Math.min(viewport.w, viewport.h) >= 720 ? 64 : 60;
  const portraitAvailW = Math.min(viewport.w - 12, 564);
  const portraitChromeReserve = viewport.h < 620 ? 216 : 244;
  const portraitAvailH = Math.max(200, viewport.h - portraitChromeReserve);
  const portraitTile = Math.max(
    24,
    Math.min(
      maxTile,
      Math.floor((portraitAvailW - 24) / board.cols),
      Math.floor((portraitAvailH - 24 - exitSpace) / board.rows),
    ),
  );
  const portraitSlotWidth = portraitTile * board.cols + 24;
  const portraitSlotHeight = portraitTile * board.rows + 24 + exitSpace;

  const landscapeAvailH = Math.max(180, viewport.h - 16);
  const landscapeTile = Math.max(
    24,
    Math.min(maxTile, Math.floor((landscapeAvailH - 24 - exitSpace) / board.rows)),
  );
  const landscapeMaxSlotWidth = landscapeTile * board.cols + 32;

  // Measure real available board space so Phaser fits with zero overlap across every viewport
  useEffect(() => {
    const el = boardSlotRef.current;
    if (!el) return;

    const reportRect = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 20 && r.height > 20) {
        onBoardViewportChange({ x: r.left, y: r.top, width: r.width, height: r.height });
      }
    };

    reportRect();
    const ro = new ResizeObserver(reportRect);
    ro.observe(el);
    window.addEventListener('resize', reportRect);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', reportRect);
    };
  }, [isShortLandscape, portraitSlotHeight, portraitSlotWidth, onBoardViewportChange]);

  useEffect(() => {
    if (!emptyStockHint) return;
    const t = window.setTimeout(() => setEmptyStockHint(null), 3200);
    return () => window.clearTimeout(t);
  }, [emptyStockHint]);

  const movesLeft = presentedHud.movesLeft;
  const goals = presentedHud.goals;
  const rainbowCharge = presentedHud.rainbowCharge;
  const rainbowCapacity = presentedHud.rainbowCapacity;
  const rainbowPct = Math.min(100, Math.round((rainbowCharge / Math.max(1, rainbowCapacity)) * 100));
  const lowMoves = movesLeft <= 5;
  const showIntroBanner = !introDismissed && Boolean(level.hintText) && !activeTool && !breezeConfirmOpen;

  const handleShovelClick = () => {
    if (isBusy) return;
    if (shovelCount <= 0) {
      setEmptyStockHint('Stock de pelles épuisé — pas de boutique dans ce chapitre.');
      return;
    }
    setEmptyStockHint(null);
    onToggleShovel();
  };

  const handleBreezeClick = () => {
    if (isBusy) return;
    if (breezeCount <= 0) {
      setEmptyStockHint('Stock de brises épuisé — pas de boutique dans ce chapitre.');
      return;
    }
    setEmptyStockHint(null);
    onRequestBreezeConfirm();
  };

  // Contextual strip content (single reserved bar — zero layout shift!)
  const renderContextualStrip = (compact = false) => {
    if (selectionInfo.canActivateSelectedBonus && selectionInfo.selectedBonusKind) {
      const bKind = selectionInfo.selectedBonusKind;
      const isSphere = bKind === 'sphere';
      const colorName = selectionInfo.sphereDominantColor ? COLOR_LABELS[selectionInfo.sphereDominantColor] : '';
      return (
        <div
          data-testid="bonus-activate-bar"
          className={`pointer-events-auto flex items-center justify-between gap-2 bg-[#FFF7E4] border-2 border-[#2E7D32] rounded-2xl px-2.5 py-1 shadow-md ${
            compact ? 'flex-col items-stretch text-center' : 'w-full max-w-[440px]'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <BonusKindIcon bonus={bKind} className="w-6 h-6 shrink-0" />
            <span className="text-[11px] sm:text-xs font-bold text-[#2D241B] leading-tight truncate">
              {isSphere
                ? `Sphère : supprime ${colorName}`
                : `${BONUS_LABELS[bKind]} (${selectionInfo.previewCellCount} cases)`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 justify-center">
            <button
              type="button"
              data-testid="btn-activate-selected-bonus"
              disabled={isBusy}
              onClick={onActivateSelectedBonus}
              className="btn-game-green rounded-xl px-3 py-1.5 text-xs font-extrabold min-h-[36px] cursor-pointer"
            >
              Activer · 1 coup
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Désélectionner"
              className="btn-game-cream rounded-xl px-2 py-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 text-[#5D3C1D]" />
            </button>
          </div>
        </div>
      );
    }

    if (emptyStockHint) {
      return (
        <div
          data-testid="tool-empty-stock-hint"
          className="pointer-events-auto bg-[#FFF4E0] border-2 border-[#B45309] rounded-xl px-3 py-1 text-[11px] sm:text-xs font-bold text-[#7C2D12] text-center shadow-sm"
        >
          {emptyStockHint}
        </div>
      );
    }

    if (showIntroBanner && level.hintText) {
      return (
        <div
          data-testid="level-intro-banner"
          className="pointer-events-auto flex items-center justify-between gap-2 bg-[#FFF7E4] border-2 border-[#96602C] rounded-2xl px-3 py-1.5 shadow-sm max-w-[460px] w-full"
        >
          <span className="text-[11px] sm:text-xs font-semibold text-[#3B2614] leading-snug">
            {level.hintText}
          </span>
          <button
            type="button"
            onClick={onDismissIntro}
            aria-label="Fermer l’astuce"
            className="w-7 h-7 rounded-full bg-[#EFE0BD] hover:bg-[#E5CE9A] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5 text-[#5A3918]" />
          </button>
        </div>
      );
    }

    if (isReplay) {
      return (
        <div className="bg-[#FFF7E4]/95 border border-[#96602C] rounded-full px-3 py-0.5 text-[11px] font-bold text-[#6B421F]">
          Entraînement · 0 étoile, 0 pièce
        </div>
      );
    }

    if (targetTaskTitle) {
      return (
        <div
          data-testid="hud-target-task"
          className="bg-[#FFF7E4]/92 border border-[#B08A52] rounded-full px-3 py-0.5 text-[11px] font-bold text-[#3A5A32] truncate max-w-[340px] shadow-xs"
        >
          Pour le jardin : {targetTaskTitle}
        </div>
      );
    }

    return <div className="h-[32px]" aria-hidden="true" />;
  };

  // Tool dock (Portrait bottom row OR Landscape right stack)
  const renderToolDock = (stacked = false) => {
    if (activeTool === 'shovel') {
      return (
        <div
          data-testid="shovel-targeting-bar"
          className={`pointer-events-auto flex items-center gap-2 ${
            stacked ? 'flex-col items-stretch w-full' : 'justify-center w-full max-w-[440px]'
          }`}
        >
          <div className="flex-1 flex items-center gap-2 bg-[#FFF7E4] border-[2.5px] border-[#2E7D32] rounded-2xl px-3 py-2 shadow-md">
            <ShovelIcon className="w-7 h-7 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="text-xs sm:text-sm font-extrabold text-[#1E4B2B]">Touche une case</div>
              <div className="text-[10px] sm:text-[11px] font-semibold text-[#5A4329]">1 pelle · 0 coup</div>
            </div>
          </div>
          <button
            type="button"
            data-testid="btn-cancel-shovel"
            onClick={onCancelShovel}
            className="btn-game-cream rounded-2xl px-4 py-2.5 text-sm font-extrabold min-h-[46px] min-w-[92px] cursor-pointer shrink-0"
          >
            Annuler
          </button>
        </div>
      );
    }

    if (breezeConfirmOpen) {
      return (
        <div
          data-testid="breeze-confirm-bar"
          className={`pointer-events-auto flex items-center gap-2 bg-[#FFF7E4] border-[2.5px] border-[#2D7E87] rounded-2xl px-3 py-2 shadow-md ${
            stacked ? 'flex-col items-stretch w-full' : 'justify-between w-full max-w-[440px]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <BreezeIcon className="w-7 h-7 shrink-0" />
            <div className="leading-tight min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#1D545B]">Mélanger le plateau ?</div>
              <div className="text-[10px] sm:text-[11px] font-semibold text-[#5A4329]">1 brise · 0 coup</div>
            </div>
          </div>
          <div className={`flex items-center gap-2 ${stacked ? 'w-full' : 'shrink-0'}`}>
            <button
              type="button"
              data-testid="btn-confirm-breeze"
              disabled={isBusy}
              onClick={onConfirmBreeze}
              className="btn-game-green rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold min-h-[44px] flex-1 cursor-pointer"
            >
              Mélanger
            </button>
            <button
              type="button"
              data-testid="btn-cancel-breeze"
              onClick={onCancelBreeze}
              className="btn-game-cream rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold min-h-[44px] cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`pointer-events-auto flex items-center justify-center ${
          stacked ? 'flex-col gap-2 w-full' : 'gap-3 w-full max-w-[380px]'
        }`}
      >
        <button
          type="button"
          data-testid="btn-tool-shovel"
          disabled={isBusy}
          aria-disabled={shovelCount <= 0}
          onClick={handleShovelClick}
          className={`btn-game-cream rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2.5 min-h-[48px] cursor-pointer ${
            stacked ? 'w-full' : 'flex-1 max-w-[172px]'
          } ${shovelCount <= 0 ? 'opacity-60 grayscale-[30%]' : ''}`}
          aria-label={`Petite pelle, ${shovelCount} disponibles`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShovelIcon className="w-7 h-7 shrink-0" />
            <span className="font-display font-extrabold text-sm text-[#3A2614]">Pelle</span>
          </div>
          <span
            className={`min-w-[26px] h-6 px-1.5 rounded-full text-xs font-extrabold tabular-nums flex items-center justify-center border ${
              shovelCount > 0
                ? 'bg-[#2E7D32] text-white border-[#1B4D20]'
                : 'bg-[#A18872] text-white border-[#6B5644]'
            }`}
          >
            {shovelCount}
          </span>
        </button>

        <button
          type="button"
          data-testid="btn-tool-breeze"
          disabled={isBusy}
          aria-disabled={breezeCount <= 0}
          onClick={handleBreezeClick}
          className={`btn-game-cream rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2.5 min-h-[48px] cursor-pointer ${
            stacked ? 'w-full' : 'flex-1 max-w-[172px]'
          } ${breezeCount <= 0 ? 'opacity-60 grayscale-[30%]' : ''}`}
          aria-label={`Brise, ${breezeCount} disponibles`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <BreezeIcon className="w-7 h-7 shrink-0" />
            <span className="font-display font-extrabold text-sm text-[#3A2614]">Brise</span>
          </div>
          <span
            className={`min-w-[26px] h-6 px-1.5 rounded-full text-xs font-extrabold tabular-nums flex items-center justify-center border ${
              breezeCount > 0
                ? 'bg-[#2E7D32] text-white border-[#1B4D20]'
                : 'bg-[#A18872] text-white border-[#6B5644]'
            }`}
          >
            {breezeCount}
          </span>
        </button>
      </div>
    );
  };

  // === SHORT-HEIGHT LANDSCAPE (e.g., 667x375, 844x390): Compact 3-Column Composition ===
  if (isShortLandscape) {
    return (
      <div
        data-testid="level-hud"
        data-layout="landscape"
        className="fixed inset-0 z-20 pointer-events-none flex flex-row items-stretch justify-center px-2.5 py-2 gap-2.5"
      >
        {/* Left column: Pause + Moves + Level/Goals + secondary Floraison */}
        <div className="w-[158px] sm:w-[178px] shrink-0 flex flex-col justify-center gap-2">
          <div className="pointer-events-auto flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="btn-level-pause"
              onClick={onPause}
              aria-label="Pause"
              className="btn-game-cream w-11 h-11 rounded-full flex items-center justify-center cursor-pointer shrink-0"
            >
              <Pause className="w-5 h-5 text-[#4A2E14]" />
            </button>
            <div
              data-testid="moves-counter"
              className={`w-13 h-13 rounded-full flex flex-col items-center justify-center shrink-0 ${
                lowMoves ? 'game-moves-medallion-urgent text-white' : 'game-moves-medallion text-[#3A2207]'
              }`}
            >
              <span
                key={`lm-${movesLeft}`}
                className="font-display font-extrabold text-lg leading-none tabular-nums animate-hud-bump"
              >
                {movesLeft}
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-tight leading-none mt-0.5">coups</span>
            </div>
          </div>

          <div className="game-pill-bar rounded-2xl px-2.5 py-2 flex flex-col gap-1.5">
            <div className="leading-tight">
              <div className="font-display font-extrabold text-xs text-[#2D241B]">Niveau {level.id}</div>
              <div className="text-[10px] font-semibold text-[#6B421F] truncate">
                {targetTaskTitle ? `Pour : ${targetTaskTitle}` : level.title}
              </div>
            </div>
            <div className="flex flex-col gap-1" data-testid="goals-bar">
              {goals.map((g) => {
                const done = g.current >= g.target;
                return (
                  <div
                    key={g.id}
                    className={`flex items-center justify-between rounded-xl px-2 py-0.5 border transition-colors ${
                      done ? 'bg-[#E2F3D2] border-[#6EA33E]' : 'bg-[#FFFDF5] border-[#D7BC8A]'
                    }`}
                  >
                    <PieceOrGoalIcon type={g.type} color={g.color} className="w-5 h-5 shrink-0" />
                    {done ? (
                      <Check
                        key={`${g.id}-done`}
                        className="w-4 h-4 text-[#246A43] animate-hud-bump"
                        aria-label="Objectif atteint"
                      />
                    ) : (
                      <span
                        key={`${g.id}-${g.current}`}
                        className="font-extrabold text-xs text-[#2D241B] tabular-nums animate-hud-bump"
                      >
                        {getCompactGoalLabel(g)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Secondary Floraison bonus charge gauge */}
          <div
            data-testid="floraison-gauge"
            className="bg-[#F4EED9]/92 border border-[#B08A52] rounded-xl px-2 py-1 flex items-center gap-1.5 shadow-xs"
          >
            <RainbowFlowerIcon className="w-4 h-4 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[9px] font-bold text-[#5A4225] mb-0.5">
                <span>Floraison · bonus</span>
                <span className="tabular-nums">
                  {rainbowCharge}/{rainbowCapacity}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#DFCFAE] rounded-full overflow-hidden border border-[#C0A271]">
                <div
                  className="h-full bg-gradient-to-r from-[#5EA63D] via-[#87BA48] to-[#F4BB42] transition-all duration-200"
                  style={{ width: `${rainbowPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center column: measured real board slot tightly hugged by side columns */}
        <div
          ref={boardSlotRef}
          data-testid="board-viewport-slot"
          className="flex-1 h-full min-w-0 relative"
          style={{ maxWidth: `${landscapeMaxSlotWidth}px` }}
        >
          <AccessibleBoardGrid
            board={board}
            selectedCell={selectionInfo.selected}
            disabled={inputBlocked || isBusy}
            liveAnnouncement={liveAnnouncement}
            onCursorChange={onCursorChange}
            onActivateCell={onActivateCursorCell}
            onEscape={onGridEscape}
          />
        </div>

        {/* Right column: Contextual bar + Stacked Tools */}
        <div className="w-[144px] sm:w-[158px] shrink-0 flex flex-col justify-center gap-2">
          <div className="min-h-[44px] flex items-center justify-center">{renderContextualStrip(true)}</div>
          {renderToolDock(true)}
        </div>
      </div>
    );
  }

  // === PORTRAIT / TABLET / DESKTOP COHESIVE CENTERED PLAY CLUSTER ===
  return (
    <div
      data-testid="level-hud"
      data-layout="portrait"
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-center items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-1.5"
    >
      {/* Top HUD — visually grouped right above the wooden board */}
      <div
        className="w-full shrink-0 flex flex-col items-center gap-1.5"
        style={{ maxWidth: `${Math.max(304, Math.min(556, portraitSlotWidth + 12))}px` }}
      >
        <div className="w-full flex items-center justify-between gap-2">
          {/* Pause button */}
          <button
            type="button"
            data-testid="btn-level-pause"
            onClick={onPause}
            aria-label="Pause"
            className="pointer-events-auto btn-game-cream w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer shrink-0"
          >
            <Pause className="w-5 h-5 text-[#4A2E14]" />
          </button>

          {/* Center Level + Primary Winning Objectives Tray (Direction C editorial clarity) */}
          <div className="pointer-events-auto game-hud-tray rounded-2xl px-2.5 min-[360px]:px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 flex-1 min-w-0">
            <div className="leading-tight min-w-0 shrink">
              <div className="font-display font-extrabold text-[11px] min-[360px]:text-xs sm:text-sm text-[#2B2016] whitespace-nowrap">
                <span className="min-[360px]:hidden">Niv. {level.id}</span>
                <span className="hidden min-[360px]:inline">Niveau {level.id}</span>
              </div>
              <div
                data-testid={targetTaskTitle ? 'hud-level-subtitle-task' : undefined}
                className="hidden min-[360px]:block text-[10px] sm:text-[11px] font-semibold truncate max-w-[115px] sm:max-w-[190px] text-[#654729]"
              >
                {targetTaskTitle ? (
                  <span className="text-[#246A43] font-bold">Pour : {targetTaskTitle}</span>
                ) : (
                  level.title
                )}
              </div>
            </div>

            <div className="flex items-center shrink-0 divide-x divide-[#DEC59A]" data-testid="goals-bar">
              {goals.map((g, idx) => {
                const done = g.current >= g.target;
                return (
                  <div
                    key={g.id}
                    aria-label={`${g.label} : ${done ? 'terminé' : `${Math.max(0, g.target - g.current)} restants`}`}
                    className={`flex items-center gap-1 ${idx === 0 ? 'pr-1.5 sm:pr-2.5' : 'pl-1.5 sm:pl-2.5 pr-1 sm:pr-2'} last:pr-0 transition-colors ${
                      done ? 'text-[#246A43]' : 'text-[#2B2016]'
                    }`}
                  >
                    <PieceOrGoalIcon
                      type={g.type}
                      color={g.color}
                      className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 drop-shadow-[0_1px_1px_rgba(40,26,10,0.18)]"
                    />
                    {done ? (
                      <span
                        key={`${g.id}-done`}
                        className="w-5 h-5 rounded-full bg-[#DCEFD0] border border-[#6DA43E] flex items-center justify-center animate-hud-bump"
                      >
                        <Check className="w-3.5 h-3.5 text-[#1F5E39]" aria-hidden="true" />
                      </span>
                    ) : (
                      <span
                        key={`${g.id}-${g.current}`}
                        className="font-display font-extrabold text-xs sm:text-[15px] text-[#2B2016] tabular-nums animate-hud-bump"
                      >
                        {getCompactGoalLabel(g)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Golden Moves Medallion */}
          <div
            data-testid="moves-counter"
            aria-label={`${movesLeft} coups restants`}
            className={`w-[54px] h-[54px] sm:w-[60px] sm:h-[60px] rounded-full flex flex-col items-center justify-center shrink-0 ${
              lowMoves ? 'game-moves-medallion-urgent text-white' : 'game-moves-medallion text-[#361F06]'
            }`}
          >
            <span
              key={`pm-${movesLeft}`}
              className="font-display font-extrabold text-xl sm:text-2xl leading-none tabular-nums animate-hud-bump"
            >
              {movesLeft}
            </span>
            <span className="text-[9px] sm:text-[10px] font-extrabold tracking-tight leading-none mt-0.5">
              coups
            </span>
          </div>
        </div>

        {/* Subordinate Floraison Bonus Gauge (sleek editorial progress bar) */}
        <div
          data-testid="floraison-gauge"
          className="bg-[#F9F1DF]/94 border border-[#BD9860] rounded-full px-3 py-0.5 flex items-center gap-2 shadow-xs w-full max-w-[274px]"
        >
          <RainbowFlowerIcon className="w-4 h-4 shrink-0" />
          <span className="text-[10px] sm:text-[11px] font-bold text-[#5A4024] shrink-0">
            Floraison
          </span>
          <div className="flex-1 h-2 bg-[#E6D5B2] rounded-full overflow-hidden border border-[#C6A774]">
            <div
              className="h-full bg-gradient-to-r from-[#4E9635] via-[#87BA48] to-[#F4BB42] transition-all duration-200"
              style={{ width: `${rainbowPct}%` }}
            />
          </div>
          <span className="text-[10px] font-extrabold text-[#654729] tabular-nums shrink-0">
            {rainbowCharge >= rainbowCapacity ? (
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
            ) : (
              `${rainbowCharge}/${rainbowCapacity}`
            )}
          </span>
        </div>
      </div>

      {/* Measured Real Center Board Slot (tightly bounded to the wooden frame so HUD & tools hug the grid!) */}
      <div
        ref={boardSlotRef}
        data-testid="board-viewport-slot"
        className="w-full relative shrink-0"
        style={{
          height: `${portraitSlotHeight}px`,
          maxWidth: `${portraitSlotWidth}px`,
        }}
      >
        <AccessibleBoardGrid
          board={board}
          selectedCell={selectionInfo.selected}
          disabled={inputBlocked || isBusy}
          liveAnnouncement={liveAnnouncement}
          onCursorChange={onCursorChange}
          onActivateCell={onActivateCursorCell}
          onEscape={onGridEscape}
        />
      </div>

      {/* Bottom Reserved Contextual Strip + Tool Dock (snug beneath board, fixed height = zero jump) */}
      <div
        className="w-full shrink-0 flex flex-col items-center gap-1.5"
        style={{ maxWidth: `${Math.max(304, Math.min(540, portraitSlotWidth + 12))}px` }}
      >
        <div className="w-full h-[40px] flex items-center justify-center">
          {renderContextualStrip(false)}
        </div>
        <div className="w-full h-[58px] flex items-center justify-center">
          {renderToolDock(false)}
        </div>
      </div>
    </div>
  );
}
