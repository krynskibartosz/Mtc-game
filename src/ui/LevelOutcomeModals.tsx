import { useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Home,
  X,
  Lock,
  CheckCircle2,
  Heart,
  HelpCircle,
  Volume2,
  VolumeX,
  Hand,
  Lightbulb,
  ChevronLeft,
} from 'lucide-react';
import { BoardState, ControlMode, GameProgress, LevelDefinition } from '../core/types';
import { LEVELS } from '../data/levels';
import {
  getHighestUnlockedLevelId,
  msUntilNextLife,
  PostVictoryRecommendation,
} from '../core/progression';
import { EXTRA_MOVES_AMOUNT, EXTRA_MOVES_COST } from '../core/board';
import { GENERATED_IMAGES } from '../data/assetManifest';
import {
  BonusKindIcon,
  CoinIcon,
  HeartIcon,
  PieceOrGoalIcon,
  StarIcon,
} from '../assets/uiIcons';
import { useDialogFocusTrap } from './useDialogFocusTrap';

function formatCountdown(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* === 1. PAUSE MODAL (with embedded Level Help & explicit real life costs) === */

interface PauseModalProps {
  level: LevelDefinition;
  hadValidMove: boolean;
  soundEnabled: boolean;
  controlMode: ControlMode;
  autoHintsEnabled: boolean;
  onToggleSound: () => void;
  onToggleControlMode: () => void;
  onToggleAutoHints: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnGarden: () => void;
}

export function PauseModal({
  level,
  hadValidMove,
  soundEnabled,
  controlMode,
  autoHintsEnabled,
  onToggleSound,
  onToggleControlMode,
  onToggleAutoHints,
  onResume,
  onRestart,
  onReturnGarden,
}: PauseModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useDialogFocusTrap(dialogRef, () => {
    if (showHelp) setShowHelp(false);
    else onResume();
  });

  const costBadge = hadValidMove ? '−1 vie' : 'Sans perdre de vie';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={showHelp ? 'Aide du niveau' : 'Pause'}
      data-testid="pause-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/68 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-sm rounded-3xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-modal-in">
        {!showHelp ? (
          <>
            <div className="text-center">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#7A4B1E]">
                Niveau {level.id} · {level.title}
              </div>
              <h2 className="font-display font-extrabold text-2xl text-[#2D241B] mt-0.5">Pause</h2>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                data-autofocus="true"
                data-testid="btn-pause-resume"
                onClick={onResume}
                className="btn-game-green w-full py-3 rounded-2xl font-display font-extrabold text-lg flex items-center justify-center gap-2 min-h-[50px] cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Reprendre
              </button>

              <button
                type="button"
                data-testid="btn-pause-help"
                onClick={() => setShowHelp(true)}
                className="btn-game-cream w-full py-2.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#246A43]" />
                Aide, bonus & obstacles
              </button>

              <button
                type="button"
                data-testid="btn-pause-restart"
                onClick={onRestart}
                className="btn-game-cream w-full py-2.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-between gap-2 min-h-[46px] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#6B421F]" />
                  Recommencer
                </span>
                <span
                  className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                    hadValidMove ? 'bg-[#FDECE8] text-[#9E2D1B]' : 'bg-[#E2F3D2] text-[#1D5432]'
                  }`}
                >
                  {costBadge}
                </span>
              </button>

              <button
                type="button"
                data-testid="btn-pause-garden"
                onClick={onReturnGarden}
                className="btn-game-cream w-full py-2.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-between gap-2 min-h-[46px] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-[#246A43]" />
                  Retour au jardin
                </span>
                <span
                  className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                    hadValidMove ? 'bg-[#FDECE8] text-[#9E2D1B]' : 'bg-[#E2F3D2] text-[#1D5432]'
                  }`}
                >
                  {costBadge}
                </span>
              </button>
            </div>

            {/* Quick inline match-3 preferences */}
            <div className="pt-2 border-t border-[#E0C799] space-y-1.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="px-3 py-2 rounded-xl bg-[#FFFDF5] border border-[#DFC496] text-xs font-bold text-[#3A2614] flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#246A43]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#8A5D3B]" />
                  )}
                  {soundEnabled ? 'Son : Oui' : 'Son : Muet'}
                </button>
                <button
                  type="button"
                  onClick={onToggleAutoHints}
                  className="px-3 py-2 rounded-xl bg-[#FFFDF5] border border-[#DFC496] text-xs font-bold text-[#3A2614] flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer"
                >
                  <Lightbulb className={`w-4 h-4 ${autoHintsEnabled ? 'text-[#C57B14]' : 'text-[#9A846B]'}`} />
                  {autoHintsEnabled ? 'Indices : Oui' : 'Indices : Non'}
                </button>
              </div>
              <button
                type="button"
                data-testid="btn-pause-control-mode"
                onClick={onToggleControlMode}
                className="w-full px-3 py-2 rounded-xl bg-[#FFFDF5] border border-[#DFC496] text-xs font-bold text-[#3A2614] flex items-center justify-between gap-2 min-h-[40px] cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Hand className="w-4 h-4 text-[#246A43]" />
                  Contrôle :
                </span>
                <span className="font-extrabold text-[#246A43]">
                  {controlMode === 'quick' ? 'Rapide' : 'Sélection par touchers'}
                </span>
              </button>
            </div>
          </>
        ) : (
          /* Embedded Level Help Guide */
          <div className="space-y-3.5" data-testid="level-help-panel">
            <div className="flex items-center justify-between">
              <button
                type="button"
                data-autofocus="true"
                onClick={() => setShowHelp(false)}
                className="btn-game-cream px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 min-h-[38px] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Retour
              </button>
              <h2 className="font-display font-extrabold text-lg text-[#2D241B]">Guide du puzzle</h2>
              <div className="w-14" aria-hidden="true" />
            </div>

            <div className="rounded-2xl bg-[#FFFDF5] border border-[#DFC496] p-3 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#7A4B1E]">Bonus de zone</div>
              <div className="space-y-1.5 text-xs text-[#3D2B19]">
                <div className="flex items-center gap-2">
                  <BonusKindIcon bonus="eclat" className="w-6 h-6 shrink-0" />
                  <span><strong>4 pièces</strong> → Éclat (zone 3×3, +1 Floraison)</span>
                </div>
                <div className="flex items-center gap-2">
                  <BonusKindIcon bonus="bourrasque" className="w-6 h-6 shrink-0" />
                  <span><strong>5 pièces</strong> → Bourrasque (zone 5×5, +2 Floraison)</span>
                </div>
                <div className="flex items-center gap-2">
                  <BonusKindIcon bonus="tourbillon" className="w-6 h-6 shrink-0" />
                  <span><strong>6 pièces</strong> → Tourbillon (zone 7×7, +3 Floraison)</span>
                </div>
                <div className="flex items-center gap-2">
                  <BonusKindIcon bonus="tempete" className="w-6 h-6 shrink-0" />
                  <span><strong>7+ pièces</strong> → Tempête (zone 9×9, +4 Floraison)</span>
                </div>
                <div className="flex items-center gap-2">
                  <BonusKindIcon bonus="sphere" className="w-6 h-6 shrink-0" />
                  <span><strong>10 charges</strong> → Sphère : échange avec une pièce pour effacer toute sa couleur.</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFFDF5] border border-[#DFC496] p-3 space-y-1.5 text-xs text-[#3D2B19]">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#7A4B1E]">Obstacles & Outils</div>
              <p><strong>Cagettes (1 ou 2 couches)</strong> : aligne à côté ou utilise un bonus.</p>
              <p><strong>Cordes</strong> : aligne la pièce attachée ou touche-la avec un bonus.</p>
              <p><strong>Capsules</strong> : descends-les jusqu’aux flèches dorées en bas (la pelle les protège).</p>
              <p><strong>Pelle & Brise</strong> : 0 coup dépensé. Le mélange automatique sans coup légal est gratuit.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* === 2. VICTORY MODAL (mock-up inspired + smart targeted-task continuity) === */

interface VictoryModalProps {
  level: LevelDefinition;
  score: number;
  starsEarned: number;
  coinsEarned: number;
  isFirstClear: boolean;
  starsTotal?: number;
  nextTaskTitle?: string | null;
  nextTaskStarCost?: number | null;
  recommendation: PostVictoryRecommendation;
  onPrimaryAction: () => void;
  onSecondaryAction: () => void;
}

export function VictoryModal({
  level,
  score,
  starsEarned,
  coinsEarned,
  isFirstClear,
  starsTotal,
  nextTaskTitle = null,
  nextTaskStarCost = null,
  recommendation,
  onPrimaryAction,
  onSecondaryAction,
}: VictoryModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef);

  const showStarStrip =
    typeof starsTotal === 'number' &&
    typeof nextTaskStarCost === 'number' &&
    nextTaskStarCost > 0 &&
    Boolean(nextTaskTitle);
  const clampedStars = showStarStrip ? Math.min(starsTotal!, nextTaskStarCost!) : 0;
  const starPct = showStarStrip ? Math.round((clampedStars / nextTaskStarCost!) * 100) : 0;
  const isTaskReady = showStarStrip && starsTotal! >= nextTaskStarCost!;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Niveau réussi"
      data-testid="victory-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/72 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-sm rounded-3xl p-5 sm:p-6 text-center space-y-3.5 animate-modal-in overflow-hidden relative">
        {/* Warm ribbon title matching reference mockup */}
        <div className="inline-block px-6 py-1.5 rounded-full bg-gradient-to-b from-[#FFF9E6] to-[#F3DEA9] border-2 border-[#A56B35] shadow-sm relative z-10">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1D4D2E] leading-none">
            Bien joué !
          </h2>
        </div>

        <p className="text-xs font-bold text-[#6B421F] relative z-10">
          Niveau {level.id} · {level.title}
        </p>

        {/* Big radiant star with rotating golden sunrays */}
        <div className="relative flex items-center justify-center py-2">
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="w-28 h-28 absolute pointer-events-none opacity-65 animate-sunrays"
          >
            {Array.from({ length: 12 }).map((_, idx) => (
              <polygon
                key={idx}
                points="60,60 54,4 66,4"
                fill="#F7C948"
                opacity={idx % 2 === 0 ? 0.52 : 0.28}
                transform={`rotate(${idx * 30} 60 60)`}
              />
            ))}
          </svg>
          <div className="relative z-10 w-20 h-20 rounded-full bg-radial from-[#FFF5B8] via-[#F4BB42]/35 to-transparent flex items-center justify-center animate-star-pop">
            <StarIcon className="w-16 h-16 drop-shadow-[0_4px_10px_rgba(180,110,12,0.45)]" />
          </div>
        </div>

        {/* Reward pill */}
        {isFirstClear ? (
          <div className="inline-flex items-center justify-center gap-3 px-4 py-2 rounded-2xl bg-[#FFFDF5] border-2 border-[#D9B97E] shadow-xs">
            <div className="flex items-center gap-1.5">
              <StarIcon className="w-5 h-5" />
              <span className="font-display font-extrabold text-base text-[#2D241B] tabular-nums">
                +{starsEarned} étoile
              </span>
            </div>
            <span className="w-px h-5 bg-[#DFC496]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <CoinIcon className="w-5 h-5" />
              <span className="font-display font-extrabold text-base text-[#2D241B] tabular-nums">
                +{coinsEarned} pièces
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] px-4 py-2.5 text-xs font-bold text-[#6B421F]">
            Entraînement réussi · 0 étoile, 0 pièce (récompenses déjà obtenues)
          </div>
        )}

        {/* Garden vignette matching mockup */}
        <div className="relative rounded-2xl overflow-hidden border-2 border-[#C89B54] h-24 sm:h-28 shadow-inner">
          <img
            src={GENERATED_IMAGES.gardenTerrainBase}
            alt="Aperçu du jardin"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1A3520]/80 to-transparent px-3 py-1.5 text-[11px] font-bold text-[#FFF7E4] flex items-center justify-between">
            <span>Score : {score}</span>
            <span>Jardin vivant</span>
          </div>
        </div>

        {/* Live Garden Star-Progress Strip linking Match-3 reward directly to the next garden task */}
        {showStarStrip && (
          <div
            data-testid="victory-star-progress"
            className={`rounded-2xl px-3.5 py-2.5 border text-left space-y-1.5 ${
              isTaskReady
                ? 'bg-[#EEF7E6] border-[#79A942]'
                : 'bg-[#FFF9E6] border-[#DFC496]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="truncate text-[#2D241B]">
                {isTaskReady ? `Prêt · ${nextTaskTitle}` : nextTaskTitle}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#7A4B1E]">
                <StarIcon className="w-3.5 h-3.5" />
                {clampedStars}/{nextTaskStarCost}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#E5D5AE] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  isTaskReady
                    ? 'bg-gradient-to-r from-[#2E8547] to-[#68B844]'
                    : 'bg-gradient-to-r from-[#E6A324] to-[#F7C948]'
                }`}
                style={{ width: `${starPct}%` }}
              />
            </div>
          </div>
        )}

        {recommendation.subtitleNote && (
          <p className="text-xs font-bold text-[#246A43] leading-snug">{recommendation.subtitleNote}</p>
        )}

        <div className="space-y-2 pt-0.5">
          <button
            type="button"
            data-autofocus="true"
            data-testid="btn-victory-primary"
            onClick={onPrimaryAction}
            className="btn-game-green w-full py-3 px-4 rounded-2xl font-display font-extrabold text-base sm:text-lg min-h-[50px] cursor-pointer"
          >
            {recommendation.primaryLabel}
          </button>

          <button
            type="button"
            data-testid="btn-victory-secondary"
            onClick={onSecondaryAction}
            className="btn-game-cream w-full py-2.5 px-4 rounded-2xl font-bold text-sm min-h-[44px] cursor-pointer"
          >
            {recommendation.secondaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* === 3. OUT OF MOVES MODAL (transparent 100-coin offer & 1-life costs) === */

interface OutOfMovesModalProps {
  board: BoardState;
  coins: number;
  lives: number;
  nextLifeMs: number;
  onBuyExtraMoves: () => void;
  onRestart: () => void;
  onReturnGarden: () => void;
  onRefillLivesDemo: () => void;
}

export function OutOfMovesModal({
  board,
  coins,
  lives,
  nextLifeMs,
  onBuyExtraMoves,
  onRestart,
  onReturnGarden,
  onRefillLivesDemo,
}: OutOfMovesModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef);

  const canBuy = !board.extraMovesUsed && coins >= EXTRA_MOVES_COST;
  const remainingGoals = board.goals.filter((g) => g.current < g.target);
  const willHitZeroLives = lives <= 1;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Plus de coups"
      data-testid="out-of-moves-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/72 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-sm rounded-3xl p-5 sm:p-6 text-center space-y-4 animate-modal-in">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#2D241B]">Plus de coups !</h2>
          <p className="text-xs font-semibold text-[#6B421F] mt-1">
            Il te reste encore un peu à récolter :
          </p>
        </div>

        <div className="space-y-2">
          {remainingGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
            const left = g.target - g.current;
            return (
              <div
                key={g.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496]"
              >
                <PieceOrGoalIcon type={g.type} color={g.color} className="w-7 h-7 shrink-0" />
                <div className="flex-1 min-w-0 text-left space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-extrabold text-[#2D241B] tabular-nums">
                      {g.current}/{g.target}
                    </span>
                    <span className="font-bold text-[#9E2D1B] tabular-nums">
                      −{left} restant{left > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EAD9B5] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#3D9350] to-[#79B842]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* +5 moves continuation offer (explicitly shows cost vs available coins) */}
        <div className="space-y-1.5">
          {!board.extraMovesUsed ? (
            <button
              type="button"
              data-autofocus={canBuy ? 'true' : undefined}
              data-testid="btn-buy-extra-moves"
              disabled={!canBuy}
              onClick={onBuyExtraMoves}
              className={`w-full py-3 px-4 rounded-2xl flex flex-col items-center justify-center min-h-[54px] ${
                canBuy
                  ? 'btn-game-gold cursor-pointer'
                  : 'bg-[#E6D9C0] border-2 border-[#C4AE88] text-[#7D6A52] opacity-85 cursor-not-allowed'
              }`}
            >
              <span className="font-display font-extrabold text-base flex items-center gap-2">
                <CoinIcon className="w-5 h-5" />
                Continuer — +{EXTRA_MOVES_AMOUNT} coups
              </span>
              <span className="text-xs font-bold mt-0.5 tabular-nums">
                {canBuy
                  ? `${EXTRA_MOVES_COST} pièces · Tu en as ${coins}`
                  : `${coins} / ${EXTRA_MOVES_COST} pièces disponibles`}
              </span>
            </button>
          ) : (
            <div
              data-testid="extra-moves-used-note"
              className="rounded-2xl bg-[#F5E8CE] border border-[#D4B782] px-3 py-2.5 text-xs font-bold text-[#6B421F]"
            >
              Prolongation +{EXTRA_MOVES_AMOUNT} coups déjà utilisée pour cette tentative.
            </div>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            data-autofocus={!canBuy ? 'true' : undefined}
            data-testid="btn-oom-restart"
            onClick={onRestart}
            className="btn-game-cream w-full py-2.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-between gap-2 min-h-[46px] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#6B421F]" />
              Recommencer
            </span>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#FDECE8] text-[#9E2D1B]">
              −1 vie
            </span>
          </button>

          <button
            type="button"
            data-testid="btn-oom-garden"
            onClick={onReturnGarden}
            className="btn-game-cream w-full py-2.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-between gap-2 min-h-[46px] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Home className="w-4 h-4 text-[#246A43]" />
              Retour au jardin
            </span>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#FDECE8] text-[#9E2D1B]">
              −1 vie
            </span>
          </button>
        </div>

        {willHitZeroLives && (
          <div className="rounded-2xl bg-[#FFFDF5] border border-[#DFC496] p-2.5 text-[11px] font-semibold text-[#5E4226] space-y-1.5">
            <p>
              Dernière vie : une vie revient toutes les 30 min
              {nextLifeMs > 0 ? ` (prochaine dans ${formatCountdown(nextLifeMs)})` : ''}.
            </p>
            <button
              type="button"
              onClick={onRefillLivesDemo}
              className="text-xs font-extrabold text-[#246A43] underline cursor-pointer"
            >
              Recharger mes vies (démo)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* === 4. LIVES MODAL === */

interface LivesModalProps {
  progress: GameProgress;
  now: number;
  onRefillDemo: () => void;
  onClose: () => void;
}

export function LivesModal({ progress, now, onRefillDemo, onClose }: LivesModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);
  const nextMs = msUntilNextLife(progress, now);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Gestion des vies"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/65 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-sm rounded-3xl p-6 text-center space-y-4 animate-modal-in">
        <div className="flex items-center justify-between">
          <div className="w-8" />
          <HeartIcon className="w-12 h-12" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="btn-game-cream w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="font-display font-extrabold text-2xl text-[#2D241B]">
          {progress.lives} / {progress.maxLives} vies
        </h2>

        <p className="text-sm text-[#594633] leading-relaxed">
          Une vie se régénère naturellement toutes les 30 minutes (max {progress.maxLives}). Tu ne perds une vie qu’en cas de défaite confirmée ou d’abandon après un premier coup valide.
        </p>

        {progress.lives < progress.maxLives && (
          <div className="rounded-xl bg-[#FFFDF5] border border-[#DFC496] px-3 py-2 text-xs font-extrabold text-[#7A4B1E] tabular-nums">
            Prochaine vie dans {formatCountdown(nextMs)}
          </div>
        )}

        <div className="space-y-2 pt-1">
          {progress.lives < progress.maxLives && (
            <button
              type="button"
              data-autofocus="true"
              onClick={onRefillDemo}
              className="btn-game-gold w-full py-3 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
            >
              <Heart className="w-4 h-4 fill-current" />
              Recharger mes vies (démo)
            </button>
          )}
          <button
            type="button"
            data-autofocus={progress.lives >= progress.maxLives ? 'true' : undefined}
            onClick={onClose}
            className="btn-game-green w-full py-3 rounded-2xl font-extrabold text-sm min-h-[46px] cursor-pointer"
          >
            Compris
          </button>
        </div>
      </div>
    </div>
  );
}

/* === 5. LEVEL SELECTOR MODAL === */

interface LevelSelectModalProps {
  progress: GameProgress;
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}

export function LevelSelectModal({ progress, onSelectLevel, onClose }: LevelSelectModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);
  const highestUnlocked = getHighestUnlockedLevelId(progress);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Choisir un niveau"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/65 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden animate-modal-in">
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#2D241B]">Niveaux du Chapitre 1</h2>
            <p className="text-xs font-semibold text-[#6B421F]">
              Première réussite : +1 étoile et +50 pièces · Rejouer : entraînement (0 étoile, 0 pièce)
            </p>
          </div>
          <button
            type="button"
            data-autofocus="true"
            onClick={onClose}
            aria-label="Fermer la sélection des niveaux"
            className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {LEVELS.map((lvl) => {
            const completed = Boolean(progress.completedLevels[lvl.id]);
            const unlocked = lvl.id <= highestUnlocked;
            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.id)}
                className={`rounded-2xl p-3 border-2 text-left transition-transform ${
                  unlocked
                    ? completed
                      ? 'bg-[#F0F7E6] border-[#79A942] hover:scale-[1.02] cursor-pointer'
                      : 'bg-[#FFFDF5] border-[#F4BB42] hover:scale-[1.02] cursor-pointer shadow-sm'
                    : 'bg-[#ECE3D0] border-[#CDBCA0] opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-extrabold text-base text-[#2D241B] tabular-nums">
                    Niv. {lvl.id}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#246A43]" />
                  ) : !unlocked ? (
                    <Lock className="w-4 h-4 text-[#8D7A64]" />
                  ) : (
                    <StarIcon className="w-4 h-4" />
                  )}
                </div>
                <div className="text-xs font-bold text-[#4B3926] truncate mt-1">{lvl.title}</div>
                <div className="text-[11px] font-semibold text-[#7A4B1E] mt-0.5 tabular-nums">
                  {lvl.moves} coups {completed ? '· Rejouer' : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
