import { useRef, useState } from 'react';
import { X, ExternalLink, CheckCircle2, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import { GameProgress, SpeciesDefinition } from '../core/types';
import { SPECIES_LIST } from '../data/species';
import { SpeciesIllustration } from '../assets/speciesArt';
import { useDialogFocusTrap } from './useDialogFocusTrap';

interface BiodexModalProps {
  progress: GameProgress;
  initialSpeciesId?: string | null;
  onClose: () => void;
}

export function BiodexModal({ progress, initialSpeciesId = null, onClose }: BiodexModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);
  const [selectedId, setSelectedId] = useState<string | null>(initialSpeciesId);
  const [selectedObsId, setSelectedObsId] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);

  const discoveredCount = Object.keys(progress.discoveredSpecies).length;
  const selectedSpecies: SpeciesDefinition | null = selectedId
    ? SPECIES_LIST.find((s) => s.id === selectedId) ?? null
    : null;

  const selectedRecord = selectedSpecies ? progress.discoveredSpecies[selectedSpecies.id] : undefined;
  const resolvedStageObsId = selectedSpecies && selectedRecord
    ? (selectedObsId && selectedRecord.observationIds.includes(selectedObsId)
        ? selectedObsId
        : selectedRecord.observationIds[selectedRecord.observationIds.length - 1])
    : undefined;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Carnet Biodex"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/65 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-2xl max-h-[90vh] rounded-3xl flex flex-col overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <div>
            <h2 className="font-display font-extrabold text-2xl text-[#2D241B] leading-tight">
              Biodex du jardin
            </h2>
            <p className="text-xs font-bold text-[#6B421F] tabular-nums">
              {discoveredCount}/{SPECIES_LIST.length} espèces observées · Collection naturaliste
            </p>
          </div>
          <button
            type="button"
            data-autofocus="true"
            onClick={onClose}
            aria-label="Fermer le Biodex"
            className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {selectedSpecies && selectedRecord ? (
            /* Detailed field-notebook species card */
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setSelectedObsId(null);
                  setShowSource(false);
                }}
                className="text-xs font-extrabold text-[#246A43] hover:underline cursor-pointer"
              >
                ← Retour aux {SPECIES_LIST.length} espèces
              </button>

              <div className="rounded-2xl overflow-hidden border-2 border-[#C8A874] bg-[#FFFDF7]">
                <div className="h-52 sm:h-64 w-full bg-[#E7DEC8]">
                  <SpeciesIllustration
                    speciesId={selectedSpecies.id}
                    observationId={resolvedStageObsId}
                    discovered
                  />
                </div>
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-display font-extrabold text-2xl text-[#2D241B]">
                        {selectedSpecies.commonName}
                      </h3>
                      <p className="text-sm italic text-[#6B421F]">{selectedSpecies.scientificName}</p>
                    </div>
                    <div className="text-xs font-bold text-[#246A43]">
                      {selectedSpecies.group} · {selectedSpecies.game.firstLocationLabel}
                    </div>
                  </div>

                  {/* Verified Natural Fact */}
                  <div className="rounded-xl p-3.5 bg-[#FFF6DF] border border-[#E2C896]">
                    <p className="text-sm sm:text-base font-semibold text-[#2D241B] leading-relaxed">
                      {selectedSpecies.nature.fact}
                    </p>
                  </div>

                  {/* Observations list (supports 2 observations on Paon-du-jour!) */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold text-[#6B421F]">
                      Observations dans le jardin ({selectedRecord.observationIds.length}/{selectedSpecies.game.observations.length})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedSpecies.game.observations.map((obs) => {
                        const seen = selectedRecord.observationIds.includes(obs.id);
                        const isActiveStage = seen && resolvedStageObsId === obs.id && selectedSpecies.game.observations.length > 1;
                        return (
                          <button
                            key={obs.id}
                            type="button"
                            disabled={!seen || selectedSpecies.game.observations.length <= 1}
                            onClick={() => seen && setSelectedObsId(obs.id)}
                            className={`rounded-xl p-3 border text-xs text-left transition-colors ${
                              seen
                                ? isActiveStage
                                  ? 'bg-[#E2F3D4] border-[#246A43] text-[#1C472C] ring-2 ring-[#87BA48]/40 cursor-pointer'
                                  : 'bg-[#EEF7E6] border-[#87BA48] text-[#214F32] cursor-pointer'
                                : 'bg-[#F5ECD9] border-[#D8C4A0] text-[#7A6248] cursor-default'
                            }`}
                          >
                            <div className="font-extrabold flex items-center gap-1.5">
                              {seen ? (
                                <CheckCircle2 className="w-4 h-4 text-[#246A43] shrink-0" />
                              ) : (
                                <Eye className="w-4 h-4 shrink-0 opacity-60" />
                              )}
                              <span>{obs.title}</span>
                            </div>
                            <p className="mt-1 leading-snug">
                              {seen ? obs.behaviorText : 'À observer au jardin après la suite des aménagements.'}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional scientific source disclosure */}
                  <div className="pt-1 border-t border-[#EBDAB8]">
                    <button
                      type="button"
                      onClick={() => setShowSource((s) => !s)}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#6B421F] hover:text-[#2D241B] cursor-pointer"
                    >
                      {showSource ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      Détails naturalistes & source vérifiée
                    </button>
                    {showSource && (
                      <div className="mt-2 p-3 rounded-xl bg-[#FAF1DC] text-xs text-[#5A4531] space-y-1">
                        <div>
                          <strong>Dans la nature :</strong> {selectedSpecies.nature.geographicScope} · Vérifié le{' '}
                          {selectedSpecies.nature.verifiedDate}
                        </div>
                        <a
                          href={selectedSpecies.nature.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#246A43] hover:underline"
                        >
                          {selectedSpecies.nature.sourceLabel}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* 12-species illustrated field-notebook grid */
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SPECIES_LIST.map((sp) => {
                const record = progress.discoveredSpecies[sp.id];
                const isDiscovered = Boolean(record);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={!isDiscovered}
                    onClick={() => {
                      setSelectedId(sp.id);
                      setSelectedObsId(null);
                    }}
                    className={`rounded-2xl overflow-hidden border-2 text-left transition-transform ${
                      isDiscovered
                        ? 'bg-[#FFFDF7] border-[#B68B4C] cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
                        : 'bg-[#F2E6CC] border-[#D6C29F] cursor-default opacity-85'
                    }`}
                  >
                    <div className="h-24 sm:h-28 w-full relative">
                      <SpeciesIllustration
                        speciesId={sp.id}
                        observationId={
                          record ? record.observationIds[record.observationIds.length - 1] : undefined
                        }
                        discovered={isDiscovered}
                      />
                      {isDiscovered && sp.game.observations.length > 1 && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#246A43]/90 text-white text-[10px] font-bold tabular-nums">
                          {record.observationIds.length}/{sp.game.observations.length}
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="font-display font-bold text-sm text-[#2D241B] truncate">
                        {isDiscovered ? sp.commonName : 'Espèce à observer'}
                      </div>
                      <div className="text-[11px] font-medium text-[#6B421F] truncate">
                        {isDiscovered ? sp.scientificName : sp.game.firstLocationLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
