import { Map, Settings, Play, Sparkles } from 'lucide-react';
import { GameProgress } from '../core/types';
import {
  getDiscoveredSpeciesCount,
  getNextUncompletedLevelId,
  hasAffordableTask,
  msUntilNextLife,
} from '../core/progression';
import { SPECIES_LIST } from '../data/species';
import { BiodexCardsIcon, CoinIcon, HeartIcon, HoneyJarIcon, NotebookIcon, StarIcon } from '../assets/uiIcons';

interface GardenHudProps {
  progress: GameProgress;
  now: number;
  onPlayNextLevel: () => void;
  onOpenLevelSelect: () => void;
  onOpenTasks: () => void;
  onOpenBiodex: () => void;
  onOpenApiary: () => void;
  onOpenWorldMap: () => void;
  onOpenSettings: () => void;
  onOpenLivesHelp: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function GardenHud({
  progress,
  now,
  onPlayNextLevel,
  onOpenLevelSelect,
  onOpenTasks,
  onOpenBiodex,
  onOpenApiary,
  onOpenWorldMap,
  onOpenSettings,
  onOpenLivesHelp,
}: GardenHudProps) {
  const nextLevelId = getNextUncompletedLevelId(progress);
  const canDoTask = hasAffordableTask(progress);
  const speciesCount = getDiscoveredSpeciesCount(progress);
  const totalTasksDone = Object.keys(progress.completedTasks).length;
  const apiaryUnlocked = Boolean(progress.completedTasks['A03']);
  const nextLifeMs = msUntilNextLife(progress, now);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* === TOP COMPACT RESOURCE BAR === */}
      <div className="w-full pt-safe px-3 sm:px-5 flex items-center justify-between gap-2">
        {/* Resources cluster */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Lives */}
          <button
            type="button"
            onClick={onOpenLivesHelp}
            aria-label={`Vies : ${progress.lives} sur ${progress.maxLives}`}
            className="game-pill-bar flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full min-h-[44px] cursor-pointer active:scale-95 transition-transform"
          >
            <HeartIcon className="w-6 h-6 shrink-0" />
            <span className="font-extrabold text-base sm:text-lg text-[#2D241B] tabular-nums">
              {progress.lives}
            </span>
            {progress.lives < progress.maxLives && (
              <span className="text-xs font-bold text-[#7A4B1E] tabular-nums">
                {formatCountdown(nextLifeMs)}
              </span>
            )}
          </button>

          {/* Coins */}
          <div
            aria-label={`Pièces : ${progress.coins}`}
            className="game-pill-bar flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full min-h-[44px]"
          >
            <CoinIcon className="w-6 h-6 shrink-0" />
            <span className="font-extrabold text-base sm:text-lg text-[#2D241B] tabular-nums" data-testid="hud-coins">
              {progress.coins}
            </span>
          </div>

          {/* Stars */}
          <div
            aria-label={`Étoiles : ${progress.stars}`}
            className="game-pill-bar flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full min-h-[44px]"
          >
            <StarIcon className="w-6 h-6 shrink-0" />
            <span className="font-extrabold text-base sm:text-lg text-[#2D241B] tabular-nums" data-testid="hud-stars">
              {progress.stars}
            </span>
          </div>
        </div>

        {/* Right utility buttons: World Map + Settings */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenWorldMap}
            aria-label="Carte des territoires"
            title="Carte des territoires"
            className="btn-game-cream flex items-center gap-1.5 px-3 py-2 rounded-2xl min-h-[44px] min-w-[44px] cursor-pointer font-bold text-sm"
          >
            <Map className="w-5 h-5 text-[#246A43] shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Territoires</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Réglages"
            title="Réglages"
            className="btn-game-cream flex items-center justify-center w-11 h-11 rounded-2xl cursor-pointer text-[#246A43]"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* === BOTTOM ACTION DOCK (Gardenscapes faithful layout) === */}
      <div className="w-full pb-safe px-3 sm:px-6 mb-1 flex items-end justify-between gap-2">
        {/* Left group: Travaux + Biodex + Rucher (when unlocked) */}
        <div className="pointer-events-auto flex items-end gap-2 sm:gap-3">
          {/* Travaux */}
          <button
            type="button"
            onClick={onOpenTasks}
            aria-label={`Carnet de travaux (${totalTasksDone} sur 15)`}
            className="relative btn-game-cream flex flex-col items-center justify-center px-3 py-2 rounded-2xl min-w-[74px] sm:min-w-[84px] min-h-[72px] cursor-pointer"
          >
            {canDoTask && (
              <span
                aria-label="Tâche réalisable"
                className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#ED765C] border-2 border-[#FFF7E4] text-white font-black text-sm flex items-center justify-center shadow-md"
              >
                !
              </span>
            )}
            <NotebookIcon className="w-9 h-9" />
            <span className="text-xs font-extrabold text-[#3A2614] leading-tight mt-0.5 whitespace-nowrap">
              Travaux
            </span>
          </button>

          {/* Biodex */}
          <button
            type="button"
            onClick={onOpenBiodex}
            aria-label={`Ouvrir le Biodex (${speciesCount} sur ${SPECIES_LIST.length} espèces)`}
            className="btn-game-cream flex flex-col items-center justify-center px-3 py-2 rounded-2xl min-w-[74px] sm:min-w-[84px] min-h-[72px] cursor-pointer"
          >
            <BiodexCardsIcon className="w-9 h-9" />
            <span className="text-xs font-extrabold text-[#3A2614] leading-tight mt-0.5 whitespace-nowrap">
              Biodex
            </span>
            <span className="text-[11px] font-extrabold text-[#246A43] tabular-nums">
              {speciesCount}/{SPECIES_LIST.length}
            </span>
          </button>

          {/* Apiary & Honey Shelf shortcut once first hive is installed */}
          {apiaryUnlocked && (
            <button
              type="button"
              onClick={onOpenApiary}
              aria-label="Ouvrir le petit rucher et l’étagère à miel"
              className="btn-game-cream flex flex-col items-center justify-center px-3 py-2 rounded-2xl min-w-[70px] min-h-[72px] cursor-pointer"
            >
              <HoneyJarIcon className="w-8 h-8" />
              <span className="text-xs font-extrabold text-[#3A2614] leading-tight mt-0.5 whitespace-nowrap">
                Rucher
              </span>
              <span className="text-[11px] font-extrabold text-[#A56B35] tabular-nums">
                {progress.apiary.honeyJars.length} pot{progress.apiary.honeyJars.length > 1 ? 's' : ''}
              </span>
            </button>
          )}
        </div>

        {/* Right group: Primary Jouer CTA + Level Selector */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="game-pill-bar px-3 py-1 rounded-full text-xs font-bold text-[#5E3A18] cursor-pointer hover:brightness-105 whitespace-nowrap"
          >
            Choisir un niveau
          </button>

          <button
            type="button"
            onClick={onPlayNextLevel}
            aria-label={`Jouer au niveau ${nextLevelId}`}
            className="btn-game-green flex items-center gap-2.5 px-5 sm:px-7 py-3 rounded-[24px] min-h-[66px] cursor-pointer"
          >
            <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white text-white shrink-0" />
            <div className="flex flex-col items-start leading-none">
              <span className="font-display font-extrabold text-xl sm:text-2xl tracking-wide whitespace-nowrap">
                Jouer
              </span>
              <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#FFF7E4] text-[#1D5432] text-xs font-extrabold tabular-nums whitespace-nowrap shadow-xs [text-shadow:none]">
                Niveau {nextLevelId}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Chapter 1 completion ribbon (unobtrusive celebration when all 15 tasks are done) */}
      {totalTasksDone === 15 && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#246A43]/95 border-2 border-[#F4BB42] text-[#FFF7E4] text-xs font-bold flex items-center gap-1.5 shadow-lg">
          <Sparkles className="w-4 h-4 text-[#F4BB42]" />
          <span>Chapitre 1 accompli · Jardin tempéré restauré</span>
        </div>
      )}
    </div>
  );
}
