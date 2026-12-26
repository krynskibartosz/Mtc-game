import { Pause, Check, Sparkles, X } from 'lucide-react';
import { BoardState, LevelDefinition, ToolKind } from '../core/types';
import { BreezeIcon, PieceOrGoalIcon, ShovelIcon } from '../assets/uiIcons';

interface LevelHudProps {
  level: LevelDefinition;
  board: BoardState;
  tools: Record<ToolKind, number>;
  activeTool: ToolKind | null;
  busy: boolean;
  onSelectShovel: () => void;
  onUseBreeze: () => void;
  onCancelTool: () => void;
  onPause: () => void;
}

export function LevelHud({
  level,
  board,
  tools,
  activeTool,
  busy,
  onSelectShovel,
  onUseBreeze,
  onCancelTool,
  onPause,
}: LevelHudProps) {
  const chargePct = Math.min(100, Math.round((board.rainbowCharge / board.rainbowCapacity) * 100));
  const lowMoves = board.movesLeft <= 5;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* === TOP PUZZLE BAR === */}
      <div className="w-full pt-safe px-3 sm:px-5 flex flex-col items-center gap-1.5">
        <div className="w-full max-w-xl flex items-center justify-between gap-2">
          {/* Level title & Pause */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause"
              className="btn-game-cream w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer text-[#3A2614] shrink-0"
            >
              <Pause className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex flex-col leading-tight game-pill-bar px-3 py-1.5 rounded-2xl">
              <span className="font-display font-extrabold text-sm text-[#2D241B]">Niveau {level.id}</span>
              <span className="text-[11px] font-semibold text-[#6B421F] truncate max-w-[130px]">{level.title}</span>
            </div>
          </div>

          {/* Illustrated Remaining Goals */}
          <div
            aria-label="Objectifs du niveau"
            className="pointer-events-auto game-pill-bar px-3 py-1.5 rounded-2xl flex items-center gap-3 min-h-[50px]"
          >
            {board.goals.map((g) => {
              const remaining = Math.max(0, g.target - g.current);
              const done = remaining === 0;
              return (
                <div key={g.id} className="flex items-center gap-1.5" data-testid={`goal-${g.id}`}>
                  <PieceOrGoalIcon type={g.type} color={g.color} className="w-7 h-7 shrink-0" />
                  {done ? (
                    <span className="w-6 h-6 rounded-full bg-[#246A43] text-white flex items-center justify-center">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="font-extrabold text-base sm:text-lg text-[#2D241B] tabular-nums">
                      {remaining}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Golden Moves Counter Circle */}
          <div
            aria-label={`${board.movesLeft} coups restants`}
            data-testid="moves-counter"
            className={`pointer-events-auto flex flex-col items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full border-[3px] shadow-md shrink-0 ${
              lowMoves
                ? 'bg-gradient-to-b from-[#F48A73] to-[#D94F36] border-[#782012] text-white'
                : 'bg-gradient-to-b from-[#FDE078] to-[#E9A92C] border-[#7D4E10] text-[#3A2207]'
            }`}
          >
            <span className="font-display font-extrabold text-xl sm:text-2xl leading-none tabular-nums">
              {board.movesLeft}
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-tight leading-none mt-0.5">
              coups
            </span>
          </div>
        </div>

        {/* Compact Floraison multicolore charge bar (never obscures board tiles) */}
        <div className="pointer-events-auto w-full max-w-md flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF7E4]/95 border-2 border-[#A56B35] shadow-sm">
          <Sparkles className="w-4 h-4 text-[#D98A16] shrink-0" />
          <span className="text-[11px] font-extrabold text-[#5E3A18] whitespace-nowrap">
            Floraison multicolore
          </span>
          <div className="flex-1 h-2.5 rounded-full bg-[#E5D3AF] overflow-hidden border border-[#C29E63]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${chargePct}%`,
                background: 'linear-gradient(90deg, #87BA48 0%, #5CAEB4 45%, #A85CE0 75%, #F4BB42 100%)',
              }}
            />
          </div>
          <span className="text-[11px] font-extrabold text-[#2D241B] tabular-nums whitespace-nowrap">
            {board.rainbowCharge}/{board.rainbowCapacity}
          </span>
        </div>

        {/* Optional targeting hint banner when Shovel is active */}
        {activeTool === 'shovel' && (
          <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#246A43] text-white text-xs font-bold shadow-md border-2 border-[#FFF1D0]">
            <span>Touche une pièce ou une cagette à dégager (hors capsule)</span>
            <button
              type="button"
              onClick={onCancelTool}
              aria-label="Annuler la petite pelle"
              className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* === BOTTOM RESCUE TOOL DOCK === */}
      <div className="w-full pb-safe px-3 sm:px-5 mb-1 flex flex-col items-center gap-1.5">
        {level.hintText && board.movesLeft >= level.moves - 1 && !activeTool && (
          <div className="px-3 py-1 rounded-full bg-[#241B12]/78 text-[#FFF7E4] text-xs font-medium text-center max-w-md">
            {level.hintText}
          </div>
        )}

        <div className="pointer-events-auto game-pill-bar px-4 py-2 rounded-3xl flex items-center gap-4">
          {/* Petite pelle */}
          <button
            type="button"
            disabled={busy || tools.shovel <= 0}
            onClick={activeTool === 'shovel' ? onCancelTool : onSelectShovel}
            aria-label={`Petite pelle (${tools.shovel} disponibles)`}
            className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-2xl min-h-[48px] transition-all cursor-pointer border-2 ${
              activeTool === 'shovel'
                ? 'bg-[#87BA48] border-[#1F5432] text-white'
                : 'bg-[#FFFDF5] border-[#C9A671] text-[#3A2614] hover:border-[#8C5A2B]'
            } disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            <ShovelIcon className="w-7 h-7 shrink-0" />
            <div className="text-left leading-tight">
              <div className="text-xs font-extrabold whitespace-nowrap">Petite pelle</div>
              <div className="text-[10px] font-semibold opacity-80 whitespace-nowrap">1 case · 0 coup</div>
            </div>
            <span className="ml-1 w-6 h-6 rounded-full bg-[#ED765C] text-white text-xs font-black flex items-center justify-center border border-[#FFF7E4] tabular-nums">
              {tools.shovel}
            </span>
          </button>

          {/* Brise */}
          <button
            type="button"
            disabled={busy || tools.breeze <= 0}
            onClick={onUseBreeze}
            aria-label={`Brise (${tools.breeze} disponibles)`}
            className="relative flex items-center gap-2 px-3.5 py-1.5 rounded-2xl min-h-[48px] bg-[#FFFDF5] border-2 border-[#C9A671] text-[#3A2614] hover:border-[#8C5A2B] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <BreezeIcon className="w-7 h-7 shrink-0" />
            <div className="text-left leading-tight">
              <div className="text-xs font-extrabold whitespace-nowrap">Brise</div>
              <div className="text-[10px] font-semibold opacity-80 whitespace-nowrap">Mélange · 0 coup</div>
            </div>
            <span className="ml-1 w-6 h-6 rounded-full bg-[#5CAEB4] text-white text-xs font-black flex items-center justify-center border border-[#FFF7E4] tabular-nums">
              {tools.breeze}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
