import { useRef, useState } from 'react';
import {
  X,
  ExternalLink,
  CheckCircle2,
  Eye,
  ChevronDown,
  ChevronUp,
  MapPin,
  Binoculars,
  ChevronLeft,
} from 'lucide-react';
import { GameProgress, SpeciesDefinition, ZoneId } from '../core/types';
import { SPECIES_LIST } from '../data/species';
import { SpeciesIllustration } from '../assets/speciesArt';
import { useDialogFocusTrap } from './useDialogFocusTrap';

interface BiodexModalProps {
  progress: GameProgress;
  initialSpeciesId?: string | null;
  onFocusSpeciesInGarden?: (speciesId: string) => void;
  onClose: () => void;
}

type ZoneFilter = 'all' | ZoneId;

const ZONE_TABS: { id: ZoneFilter; label: string }[] = [
  { id: 'all', label: 'Toutes' },
  { id: 'jardin_retrouve', label: 'Jardin' },
  { id: 'coin_sauvage', label: 'Sauvage' },
  { id: 'petit_rucher', label: 'Rucher' },
];

const ZONE_FULL_LABEL: Record<ZoneId, string> = {
  jardin_retrouve: 'Le jardin retrouvé',
  coin_sauvage: 'Le coin sauvage',
  petit_rucher: 'Le petit rucher',
};

export function BiodexModal({
  progress,
  initialSpeciesId = null,
  onFocusSpeciesInGarden,
  onClose,
}: BiodexModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);
  const [selectedId, setSelectedId] = useState<string | null>(initialSpeciesId);
  const [selectedObsId, setSelectedObsId] = useState<string | null>(null);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [showSource, setShowSource] = useState(false);

  const discoveredCount = Object.keys(progress.discoveredSpecies).length;
  const completionPct = Math.round((discoveredCount / SPECIES_LIST.length) * 100);

  const selectedSpecies: SpeciesDefinition | null = selectedId
    ? SPECIES_LIST.find((s) => s.id === selectedId) ?? null
    : null;

  const selectedRecord = selectedSpecies ? progress.discoveredSpecies[selectedSpecies.id] : undefined;
  const resolvedStageObsId =
    selectedSpecies && selectedRecord
      ? selectedObsId && selectedRecord.observationIds.includes(selectedObsId)
        ? selectedObsId
        : selectedRecord.observationIds[selectedRecord.observationIds.length - 1]
      : undefined;

  const filteredSpecies =
    zoneFilter === 'all'
      ? SPECIES_LIST
      : SPECIES_LIST.filter((s) => s.game.zoneId === zoneFilter);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Carnet Biodex"
      data-testid="biodex-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/68 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-2xl max-h-[90vh] rounded-3xl flex flex-col overflow-hidden animate-modal-in">
        {/* Naturalist field-journal header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b-2 border-[#DFC496] bg-gradient-to-b from-[#FAF0D6] to-[#F3E1B9] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#2D241B] leading-tight">
                  Biodex du jardin
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#246A43]/12 border border-[#246A43]/30 text-[11px] font-extrabold text-[#1E5637] tabular-nums">
                  {discoveredCount}/{SPECIES_LIST.length}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#6B421F] mt-0.5">
                Carnet d’observations naturalistes · 12 espèces réelles
              </p>
            </div>
            <button
              type="button"
              data-autofocus="true"
              onClick={onClose}
              aria-label="Fermer le Biodex"
              className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Slim tactile completion progress bar */}
          <div className="flex items-center gap-2.5">
            <div
              className="flex-1 h-2 rounded-full bg-[#DFCCA2] border border-[#C6A772] overflow-hidden"
              role="progressbar"
              aria-valuenow={discoveredCount}
              aria-valuemin={0}
              aria-valuemax={SPECIES_LIST.length}
              aria-label="Progression de la collection Biodex"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#3D9350] via-[#5EB342] to-[#87BA48] transition-[width] duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-[11px] font-extrabold text-[#5D3B1A] tabular-nums shrink-0">
              {completionPct}%
            </span>
          </div>

          {/* Habitat filter tabs (visible on the collection grid view) */}
          {!(selectedSpecies && selectedRecord) && (
            <div
              role="tablist"
              aria-label="Filtrer par milieu du jardin"
              className="grid grid-cols-4 gap-1.5 pt-0.5"
            >
              {ZONE_TABS.map((tab) => {
                const isSelected = zoneFilter === tab.id;
                const tabList =
                  tab.id === 'all'
                    ? SPECIES_LIST
                    : SPECIES_LIST.filter((s) => s.game.zoneId === tab.id);
                const tabDiscovered = tabList.filter((s) => Boolean(progress.discoveredSpecies[s.id])).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-testid={`biodex-tab-${tab.id}`}
                    onClick={() => setZoneFilter(tab.id)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition-colors flex items-center justify-center gap-1 min-h-[34px] cursor-pointer ${
                      isSelected
                        ? 'bg-[#246A43] text-[#FFFDF5] border border-[#17482C] shadow-xs'
                        : 'bg-[#FFF8E6] text-[#5B3D20] border border-[#D8BC8B] hover:bg-[#FFFDF5]'
                    }`}
                  >
                    <span className="truncate">{tab.label}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        isSelected ? 'text-[#D6F5B8]' : 'text-[#845C36]'
                      }`}
                    >
                      {tabDiscovered}/{tabList.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {selectedSpecies && selectedRecord ? (
            /* Detailed field-notebook species plate spread */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setSelectedObsId(null);
                    setShowSource(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#246A43] hover:underline cursor-pointer min-h-[34px]"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Retour au carnet ({SPECIES_LIST.length})
                </button>

                {onFocusSpeciesInGarden && (
                  <button
                    type="button"
                    data-testid="btn-biodex-focus-garden"
                    onClick={() => onFocusSpeciesInGarden(selectedSpecies.id)}
                    className="btn-game-gold px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 min-h-[34px] cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Voir dans le jardin
                  </button>
                )}
              </div>

              <div className="rounded-2xl overflow-hidden border-2 border-[#C8A874] bg-[#FFFDF7] shadow-sm">
                <div className="relative h-52 sm:h-64 w-full bg-[#E7DEC8]">
                  <SpeciesIllustration
                    speciesId={selectedSpecies.id}
                    observationId={resolvedStageObsId}
                    discovered
                  />
                  {/* Inked specimen stamp */}
                  <span className="field-stamp absolute top-3 left-3 text-[10px] tracking-[0.07em]">
                    Observé
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-[#251A10]/78 text-[#FFF8E4] text-[11px] font-bold">
                    {ZONE_FULL_LABEL[selectedSpecies.game.zoneId]}
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-display font-extrabold text-2xl text-[#2D241B] leading-tight">
                        {selectedSpecies.commonName}
                      </h3>
                      <p className="text-sm italic font-medium text-[#6B421F]">
                        {selectedSpecies.scientificName}
                      </p>
                    </div>
                    <div className="text-xs font-extrabold text-[#246A43] bg-[#EEF7E6] border border-[#B5D692] px-2.5 py-1 rounded-xl">
                      {selectedSpecies.group} · {selectedSpecies.game.firstLocationLabel}
                    </div>
                  </div>

                  <div className="journal-divider" />

                  {/* Verified Natural Fact */}
                  <div className="rounded-xl p-3.5 bg-[#FFF6DF] border border-[#E2C896]">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#825221] mb-1">
                      Note de terrain
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-[#2D241B] leading-relaxed">
                      {selectedSpecies.nature.fact}
                    </p>
                  </div>

                  {/* Observations list (supports tactile life-stage switcher on Paon-du-jour!) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-extrabold text-[#6B421F]">
                        Observations au jardin ({selectedRecord.observationIds.length}/
                        {selectedSpecies.game.observations.length})
                      </h4>
                      {selectedSpecies.game.observations.length > 1 &&
                        selectedRecord.observationIds.length > 1 && (
                          <span className="text-[11px] font-bold text-[#246A43]">
                            Touche un stade pour changer la planche
                          </span>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedSpecies.game.observations.map((obs) => {
                        const seen = selectedRecord.observationIds.includes(obs.id);
                        const isActiveStage =
                          seen &&
                          resolvedStageObsId === obs.id &&
                          selectedSpecies.game.observations.length > 1;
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
                              {seen
                                ? obs.behaviorText
                                : 'À observer au jardin après la suite des aménagements.'}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional scientific source disclosure */}
                  <div className="pt-2 border-t border-[#EBDAB8]">
                    <button
                      type="button"
                      aria-expanded={showSource}
                      onClick={() => setShowSource((s) => !s)}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#6B421F] hover:text-[#2D241B] cursor-pointer"
                    >
                      {showSource ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      Détails naturalistes & source vérifiée
                    </button>
                    {showSource && (
                      <div className="mt-2 p-3 rounded-xl bg-[#FAF1DC] text-xs text-[#5A4531] space-y-1">
                        <div>
                          <strong>Dans la nature :</strong> {selectedSpecies.nature.geographicScope} ·
                          Vérifié le {selectedSpecies.nature.verifiedDate}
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
            /* Illustrated field-notebook specimen grid */
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" role="tabpanel">
              {filteredSpecies.map((sp) => {
                const record = progress.discoveredSpecies[sp.id];
                const isDiscovered = Boolean(record);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    data-testid={`biodex-card-${sp.id}`}
                    disabled={!isDiscovered}
                    onClick={() => {
                      setSelectedId(sp.id);
                      setSelectedObsId(null);
                    }}
                    className={`rounded-2xl overflow-hidden border-2 text-left transition-transform ${
                      isDiscovered
                        ? 'bg-[#FFFDF7] border-[#B68B4C] shadow-xs cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
                        : 'bg-[#F4E9D2] border-[#D7C29B] cursor-default'
                    }`}
                  >
                    <div className="h-24 sm:h-28 w-full relative">
                      <SpeciesIllustration
                        speciesId={sp.id}
                        observationId={
                          record
                            ? record.observationIds[record.observationIds.length - 1]
                            : undefined
                        }
                        discovered={isDiscovered}
                      />
                      {isDiscovered && sp.game.observations.length > 1 && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#246A43]/92 text-white text-[10px] font-bold tabular-nums">
                          {record.observationIds.length}/{sp.game.observations.length}
                        </span>
                      )}
                      {!isDiscovered && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-[#FFF7E4]/85 border border-[#C5A472] flex items-center justify-center text-[#7A5934]"
                        >
                          <Binoculars className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="font-display font-bold text-sm text-[#2D241B] truncate">
                        {isDiscovered ? sp.commonName : 'À observer'}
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

