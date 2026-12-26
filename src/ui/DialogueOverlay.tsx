import { useState } from 'react';
import { ChevronRight, SkipForward } from 'lucide-react';
import { DialogueLine } from '../core/types';
import { GENERATED_IMAGES } from '../data/assetManifest';

interface DialogueOverlayProps {
  lines: DialogueLine[];
  onDone: () => void;
}

export function DialogueOverlay({ lines, onDone }: DialogueOverlayProps) {
  const [index, setIndex] = useState(0);
  if (lines.length === 0) return null;

  const current = lines[Math.min(index, lines.length - 1)];
  const isLast = index >= lines.length - 1;
  const speakerName = current.speaker === 'lina' ? 'Lina' : 'Noé';
  const portrait = current.speaker === 'lina' ? GENERATED_IMAGES.portraitLina : GENERATED_IMAGES.portraitNoe;

  const handleNext = () => {
    if (isLast) onDone();
    else setIndex((i) => i + 1);
  };

  return (
    <div
      role="dialog"
      aria-label={`Dialogue avec ${speakerName}`}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl pb-safe"
    >
      <div className="game-panel rounded-3xl p-3.5 sm:p-4 flex items-center gap-3.5">
        <img
          src={portrait}
          alt={speakerName}
          referrerPolicy="no-referrer"
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#A56B35] shrink-0"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-extrabold text-base text-[#246A43]">{speakerName}</span>
            <button
              type="button"
              onClick={onDone}
              className="text-xs font-bold text-[#7A5D40] hover:text-[#2D241B] flex items-center gap-1 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Passer
            </button>
          </div>
          <p className="text-sm font-semibold text-[#2D241B] leading-snug mt-1">{current.text}</p>
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="btn-game-green px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 min-h-[38px] cursor-pointer"
            >
              <span>{isLast ? 'Compris' : 'Suite'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
