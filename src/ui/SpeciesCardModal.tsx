import { useRef, useState } from 'react';
import { Binoculars, CheckCircle2, BookOpen, MapPin, X } from 'lucide-react';
import { SPECIES_BY_ID } from '../data/species';
import { SpeciesIllustration } from '../assets/speciesArt';
import { sound } from '../game/sound';
import { useDialogFocusTrap } from './useDialogFocusTrap';

interface SpeciesCardModalProps {
  speciesId: string;
  observationId: string;
  isNewSpecies: boolean;
  onConfirmReveal: () => void;
  onOpenInBiodex: (speciesId: string) => void;
  onFocusInGarden?: (speciesId: string) => void;
  onClose: () => void;
}

/**
 * Two-beat voluntary wildlife encounter card (Alba-inspired naturalist viewfinder):
 * 1) Live observation vignette framed by delicate optical reticles & habitat caption —
 *    player can explicitly reveal OR dismiss ("Plus tard" / X / Escape) without recording or blocking.
 * 2) Sunlit optical shutter flash + inked "Observé" botanical stamp reveal the full painted plate.
 */
export function SpeciesCardModal({
  speciesId,
  observationId,
  isNewSpecies,
  onConfirmReveal,
  onOpenInBiodex,
  onFocusInGarden,
  onClose,
}: SpeciesCardModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);
  const [revealed, setRevealed] = useState(false);

  const sp = SPECIES_BY_ID[speciesId];
  if (!sp) return null;
  const obs = sp.game.observations.find((o) => o.id === observationId) ?? sp.game.observations[0];

  const handleReveal = () => {
    sound.shutter();
    onConfirmReveal();
    setRevealed(true);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={revealed ? `Carte Biodex : ${sp.commonName}` : `Observation : ${obs.title}`}
      data-testid="species-card-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142316]/68 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-sm rounded-3xl overflow-hidden animate-modal-in">
        {/* Top banner with explicit close control */}
        <div className="relative px-4 py-3 bg-gradient-to-r from-[#F4BB42] via-[#F9CF66] to-[#F4BB42] border-b-2 border-[#A56B35] flex items-center justify-center gap-2 text-[#3A2207]">
          <Binoculars className="w-5 h-5" />
          <span className="font-display font-extrabold text-base">
            {revealed
              ? isNewSpecies
                ? 'Nouvelle découverte !'
                : 'Nouvelle observation !'
              : 'Rencontre au jardin'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’observation"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-[#FFF7E4]/92 border border-[#A56B35] flex items-center justify-center text-[#3A2207] hover:bg-[#FFF7E4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-center">
          <div
            className={`relative rounded-2xl overflow-hidden border-2 border-[#C8A874] aspect-[4/3] w-full shadow-inner ${
              revealed ? 'animate-species-reveal' : ''
            }`}
          >
            <SpeciesIllustration speciesId={sp.id} observationId={obs.id} discovered={revealed} />

            {/* Pre-reveal Alba-inspired optical viewfinder */}
            {!revealed && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute inset-3">
                  <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#FFF8E4]/95 rounded-tl-sm" />
                  <span className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#FFF8E4]/95 rounded-tr-sm" />
                  <span className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#FFF8E4]/95 rounded-bl-sm" />
                  <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#FFF8E4]/95 rounded-br-sm" />
                </div>
                {/* Delicate center optical focus reticle */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full border border-[#FFF8E4]/75 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFF8E4]/85" />
                </div>
                {/* Habitat caption inside lower viewfinder */}
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#241A10]/70 text-[#FFF8E4] text-[10px] font-bold whitespace-nowrap">
                  {sp.game.firstLocationLabel}
                </div>
              </div>
            )}

            {/* Post-reveal sunlit shutter flash + inked botanical stamp */}
            {revealed && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#FFFDF0] animate-shutter-flash"
                />
                <span className="field-stamp animate-stamp-drop absolute top-2.5 left-2.5 text-[10px] tracking-[0.07em]">
                  Observé · Biodex
                </span>
              </>
            )}
          </div>

          {!revealed ? (
            <>
              <div className="space-y-1">
                <h3 className="font-display font-extrabold text-xl text-[#2D241B]">{obs.title}</h3>
                <p className="text-sm text-[#594633] leading-relaxed">{obs.behaviorText}</p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  data-autofocus="true"
                  data-testid="btn-species-reveal"
                  onClick={handleReveal}
                  className="btn-game-green w-full py-3 rounded-2xl font-extrabold text-base cursor-pointer min-h-[48px]"
                >
                  Révéler la carte Biodex
                </button>
                <button
                  type="button"
                  data-testid="btn-species-later"
                  onClick={onClose}
                  className="btn-game-cream w-full py-2.5 rounded-2xl font-extrabold text-sm cursor-pointer min-h-[44px]"
                >
                  Plus tard
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="font-display font-extrabold text-2xl text-[#2D241B] leading-tight">
                  {sp.commonName}
                </h3>
                <p className="text-xs italic font-semibold text-[#6B421F] mt-0.5">
                  {sp.scientificName} · {sp.group}
                </p>
              </div>

              <div className="rounded-2xl p-3.5 bg-[#FFFDF5] border border-[#DFC496] text-sm font-semibold text-[#2D241B] leading-relaxed">
                {sp.nature.fact}
              </div>

              <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#246A43]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Ajouté au Biodex ({sp.game.firstLocationLabel})</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenInBiodex(sp.id)}
                  className="btn-game-cream py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#246A43]" />
                  Ouvrir Biodex
                </button>
                <button
                  type="button"
                  onClick={() => (onFocusInGarden ? onFocusInGarden(sp.id) : onClose())}
                  className="btn-game-gold py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Voir au jardin
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

