import { CheckCircle2, Play, RotateCcw, Home, X, Lock, Heart } from 'lucide-react';
import { BoardState, GameProgress, LevelDefinition } from '../core/types';
import { EXTRA_MOVES_AMOUNT, EXTRA_MOVES_COST } from '../core/board';
import { getHighestUnlockedLevelId } from '../core/progression';
import { LEVELS } from '../data/levels';
import { CoinIcon, HeartIcon, PieceOrGoalIcon, StarIcon } from '../assets/uiIcons';

export function PauseModal({
  level,
  hadValidMove,
  onResume,
  onRestart,
  onReturnGarden,
}: {
  level: LevelDefinition;
  hadValidMove: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnGarden: () => void;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Partie en pause" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/65">
      <div className="game-panel w-full max-w-sm rounded-3xl p-6 text-center space-y-4">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#2D241B]">Pause</h2>
          <p className="text-sm font-semibold text-[#6B421F]">
            Niveau {level.id} · {level.title}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="btn-game-green w-full py-3 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            Reprendre
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="btn-game-gold w-full py-3 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Recommencer {hadValidMove ? '(coûte 1 vie)' : '(gratuit)'}
          </button>

          <button
            type="button"
            onClick={onReturnGarden}
            className="btn-game-cream w-full py-3 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Retour au jardin {hadValidMove ? '(abandonne)' : ''}
          </button>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({
  level,
  score,
  starsEarned,
  coinsEarned,
  isFirstClear,
  hasTaskReady,
  onReturnGarden,
  onPlayNext,
  hasNextLevel,
}: {
  level: LevelDefinition;
  score: number;
  starsEarned: number;
  coinsEarned: number;
  isFirstClear: boolean;
  hasTaskReady: boolean;
  onReturnGarden: () => void;
  onPlayNext: () => void;
  hasNextLevel: boolean;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Victoire !" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/65">
      <div className="game-panel w-full max-w-sm rounded-3xl p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#EEF7E6] border-2 border-[#87BA48] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10 text-[#246A43]" />
        </div>

        <div>
          <h2 className="font-display font-extrabold text-3xl text-[#246A43]">Bravo !</h2>
          <p className="text-sm font-semibold text-[#6B421F] mt-0.5">
            Niveau {level.id} réussi · Score {score}
          </p>
        </div>

        {isFirstClear ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl p-3 bg-[#FFFDF5] border-2 border-[#E2C282] flex flex-col items-center">
              <StarIcon className="w-8 h-8" />
              <span className="font-extrabold text-lg text-[#2D241B] tabular-nums mt-1">+{starsEarned} étoile</span>
            </div>
            <div className="rounded-2xl p-3 bg-[#FFFDF5] border-2 border-[#E2C282] flex flex-col items-center">
              <CoinIcon className="w-8 h-8" />
              <span className="font-extrabold text-lg text-[#2D241B] tabular-nums mt-1">+{coinsEarned} pièces</span>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl p-3 bg-[#FFF8E4] border border-[#DFC496] text-xs font-bold text-[#6B421F]">
            Mode entraînement : ce niveau a déjà offert son étoile.
          </div>
        )}

        {hasTaskReady && (
          <p className="text-xs font-extrabold text-[#246A43] bg-[#EEF7E6] px-3 py-2 rounded-xl border border-[#87BA48]">
            Un nouvel aménagement t’attend dans le carnet de travaux !
          </p>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onReturnGarden}
            className="btn-game-green w-full py-3.5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 min-h-[50px] cursor-pointer"
          >
            <Home className="w-5 h-5" />
            Retour au jardin
          </button>
          {hasNextLevel && (
            <button
              type="button"
              onClick={onPlayNext}
              className="btn-game-gold w-full py-3 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Niveau suivant
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function OutOfMovesModal({
  board,
  coins,
  onBuyExtraMoves,
  onRestart,
  onReturnGarden,
}: {
  board: BoardState;
  coins: number;
  onBuyExtraMoves: () => void;
  onRestart: () => void;
  onReturnGarden: () => void;
}) {
  const canContinue = !board.extraMovesUsed && coins >= EXTRA_MOVES_COST;

  return (
    <div role="dialog" aria-modal="true" aria-label="Plus de coups" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/65">
      <div className="game-panel w-full max-w-sm rounded-3xl p-6 text-center space-y-4">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#2D241B]">Plus de coups !</h2>
          <p className="text-sm font-medium text-[#6B421F] mt-1">
            Objectifs restants à accomplir :
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 py-2 px-3 rounded-2xl bg-[#FFFDF5] border border-[#DFC496]">
          {board.goals.map((g) => {
            const rem = Math.max(0, g.target - g.current);
            return (
              <div key={g.id} className="flex items-center gap-1.5">
                <PieceOrGoalIcon type={g.type} color={g.color} className="w-7 h-7" />
                <span className={`font-extrabold text-base tabular-nums ${rem === 0 ? 'text-[#246A43]' : 'text-[#C94A32]'}`}>
                  {rem === 0 ? 'OK' : rem}
                </span>
              </div>
            );
          })}
        </div>

        {!board.extraMovesUsed && (
          <button
            type="button"
            disabled={!canContinue}
            onClick={onBuyExtraMoves}
            className="btn-game-green w-full py-3.5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 min-h-[52px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>+{EXTRA_MOVES_AMOUNT} coups</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/20 text-sm tabular-nums">
              <CoinIcon className="w-4 h-4" />
              {EXTRA_MOVES_COST}
            </span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="btn-game-gold py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Recommencer
          </button>
          <button
            type="button"
            onClick={onReturnGarden}
            className="btn-game-cream py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Jardin
          </button>
        </div>

        <p className="text-[11px] font-medium text-[#7A5D40]">
          Prolonger poursuit cette tentative sans perdre de vie. Quitter ou recommencer retire 1 vie.
        </p>
      </div>
    </div>
  );
}

export function LivesModal({
  progress,
  onRefillDemo,
  onClose,
}: {
  progress: GameProgress;
  onRefillDemo: () => void;
  onClose: () => void;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Vies" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/65">
      <div className="game-panel w-full max-w-sm rounded-3xl p-6 text-center space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-xl text-[#2D241B]">Mes vies</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="btn-game-cream w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 py-2">
          {Array.from({ length: progress.maxLives }).map((_, i) => (
            <HeartIcon key={i} className={`w-9 h-9 ${i < progress.lives ? 'opacity-100' : 'opacity-25 grayscale'}`} />
          ))}
        </div>

        <p className="text-sm text-[#594633]">
          Une vie se régénère automatiquement toutes les 30 minutes. Aucune dépense en argent réel n’existe dans ce prototype.
        </p>

        {progress.lives < progress.maxLives ? (
          <button
            type="button"
            onClick={onRefillDemo}
            className="btn-game-green w-full py-3 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-current" />
            Recharger mes vies — démo
          </button>
        ) : (
          <div className="text-sm font-extrabold text-[#246A43]">Tes 5 vies sont déjà au maximum !</div>
        )}
      </div>
    </div>
  );
}

export function LevelSelectModal({
  progress,
  onSelectLevel,
  onClose,
}: {
  progress: GameProgress;
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}) {
  const highestUnlocked = getHighestUnlockedLevelId(progress);

  return (
    <div role="dialog" aria-modal="true" aria-label="Choisir un niveau" className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/65">
      <div className="game-panel w-full max-w-lg max-h-[86vh] rounded-3xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#2D241B]">Les 20 niveaux</h2>
            <p className="text-xs font-semibold text-[#6B421F]">
              Rejouer un niveau réussi est un entraînement (l’étoile s’obtient une seule fois).
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {LEVELS.map((lv) => {
            const done = Boolean(progress.completedLevels[lv.id]);
            const unlocked = lv.id <= highestUnlocked;
            return (
              <button
                key={lv.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(lv.id)}
                className={`rounded-2xl p-3 border-2 text-center flex flex-col items-center justify-center gap-1 min-h-[84px] transition-transform ${
                  unlocked
                    ? done
                      ? 'bg-[#EEF7E6] border-[#87BA48] cursor-pointer hover:scale-[1.03]'
                      : 'bg-[#FFFDF5] border-[#F4BB42] cursor-pointer hover:scale-[1.03]'
                    : 'bg-[#EDE0C6] border-[#D3BE97] opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="font-display font-extrabold text-lg text-[#2D241B] tabular-nums">{lv.id}</span>
                  {done ? (
                    <StarIcon className="w-4 h-4" />
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5 text-[#7A6248]" />
                  ) : null}
                </div>
                <span className="text-[11px] font-bold text-[#594633] leading-tight line-clamp-2">{lv.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
