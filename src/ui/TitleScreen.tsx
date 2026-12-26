import { useEffect } from 'react';
import { GENERATED_IMAGES } from '../data/assetManifest';
import { BiodexTitleEmblem } from '../assets/uiIcons';

interface TitleScreenProps {
  hasExistingSave: boolean;
  onStart: () => void;
}

export function TitleScreen({ hasExistingSave, onStart }: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <main className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#1D3E29]">
      {/* Illustrated Key Art Backdrop */}
      <img
        src={GENERATED_IMAGES.titleKeyArt}
        alt="Jardin fleuri ensoleillé de BIODEX"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Gentle readability scrim preserving sunlit warmth */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1A3520]/45 via-transparent to-[#1B2B18]/75 pointer-events-none" />

      {/* Upper-center Title Emblem over negative space */}
      <header className="relative z-10 w-full flex flex-col items-center pt-safe px-6 mt-6 sm:mt-10 text-center">
        <BiodexTitleEmblem />
      </header>

      {/* Bottom primary CTA & promise */}
      <section className="relative z-10 w-full max-w-md px-6 pb-safe mb-6 sm:mb-10 flex flex-col items-center gap-4 text-center">
        <p className="text-base sm:text-lg font-semibold text-[#FFF7E4] drop-shadow-[0_2px_6px_rgba(16,28,14,0.85)] max-w-sm leading-snug">
          Gagne des étoiles, transforme ton jardin et découvre toute la vie qui s’y installe.
        </p>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="btn-game-green px-10 py-4 rounded-2xl text-xl sm:text-2xl font-display font-bold tracking-wide cursor-pointer min-h-[56px] whitespace-nowrap"
        >
          {hasExistingSave ? 'Reprendre mon jardin' : 'Entrer au jardin'}
        </button>

        <p className="text-xs font-medium text-[#FFF1D0]/90 tracking-wide whitespace-nowrap">
          Glisser ou toucher · Flèches + Entrée · Sauvegarde locale
        </p>
      </section>
    </main>
  );
}
