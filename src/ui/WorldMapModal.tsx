import { useState } from 'react';
import { X, MapPin, Lock, CheckCircle2 } from 'lucide-react';
import { WORLD_TERRITORIES, FutureTerritory } from '../data/world';
import { GENERATED_IMAGES } from '../data/assetManifest';

interface WorldMapModalProps {
  tasksDone: number;
  speciesDone: number;
  onClose: () => void;
}

export function WorldMapModal({ tasksDone, speciesDone, onClose }: WorldMapModalProps) {
  const [selected, setSelected] = useState<FutureTerritory>(WORLD_TERRITORIES[0]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carte des territoires"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/65"
    >
      <div className="game-panel w-full max-w-2xl max-h-[90vh] rounded-3xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#2D241B]">
              Carte des territoires
            </h2>
            <p className="text-xs font-semibold text-[#6B421F]">
              Chapitre 1 jouable · Les autres milieux sont présentés comme chapitres futurs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la carte des territoires"
            className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Interactive illustrated map */}
          <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden border-2 border-[#A56B35] bg-[#E8DCC0]">
            <img
              src={GENERATED_IMAGES.worldMapArt}
              alt="Carte illustrée des territoires de BIODEX"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            {WORLD_TERRITORIES.map((t) => {
              const isSelected = selected.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelected(t)}
                  style={{ left: `${t.xPercent}%`, top: `${t.yPercent}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 shadow-md border-2 transition-transform cursor-pointer whitespace-nowrap ${
                    t.available
                      ? 'bg-[#246A43] text-white border-[#FFF1D0]'
                      : 'bg-[#FFF7E4]/95 text-[#5E4832] border-[#A56B35]'
                  } ${isSelected ? 'scale-110 ring-2 ring-[#F4BB42]' : 'hover:scale-105'}`}
                >
                  {t.available ? (
                    <MapPin className="w-3.5 h-3.5 text-[#F4BB42]" />
                  ) : (
                    <Lock className="w-3 h-3 opacity-75" />
                  )}
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>

          {/* Selected territory detail card */}
          <div className="rounded-2xl p-4 bg-[#FFFDF5] border-2 border-[#DFC496] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#6B421F]">
                <span>{selected.subtitle}</span>
                {selected.available && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#246A43] tabular-nums">
                      {tasksDone}/15 tâches · {speciesDone}/12 espèces
                    </span>
                  </>
                )}
              </div>
              <h3 className="font-display font-extrabold text-lg text-[#2D241B]">{selected.name}</h3>
              <p className="text-sm text-[#594633] leading-snug">{selected.previewNote}</p>
            </div>

            {selected.available ? (
              <button
                type="button"
                onClick={onClose}
                className="btn-game-green px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 min-h-[44px] shrink-0 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                Rester au jardin
              </button>
            ) : (
              <div className="px-4 py-2 rounded-xl bg-[#EFE2C6] border border-[#C9AE7E] text-xs font-extrabold text-[#6B421F] text-center shrink-0 whitespace-nowrap">
                Chapitre futur · À venir
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
