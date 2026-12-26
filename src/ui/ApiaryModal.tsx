import { useState } from 'react';
import { X, CheckCircle2, Sparkles, Flower2, Droplets } from 'lucide-react';
import { GameProgress, HoneyJar } from '../core/types';
import { GENERATED_IMAGES } from '../data/assetManifest';
import { HoneyJarIcon } from '../assets/uiIcons';
import { sound } from '../game/sound';

interface ApiaryModalProps {
  progress: GameProgress;
  initialAction?: 'observe' | 'harvest' | null;
  onMarkObserved: () => void;
  onCompleteHarvest: (labelId: HoneyJar['labelId'], title: string) => void;
  onClose: () => void;
}

const LABELS: Array<{
  id: HoneyJar['labelId'];
  title: string;
  labelColor: string;
  accentColor: string;
}> = [
  { id: 'fleurs_jardin', title: 'Fleurs du jardin', labelColor: '#FFF7E4', accentColor: '#246A43' },
  { id: 'trefle_soleil', title: 'Trèfle & lavande', labelColor: '#F6E8FF', accentColor: '#9851D6' },
  { id: 'premier_rucher', title: 'Premier rucher', labelColor: '#FFE8D6', accentColor: '#ED765C' },
];

export function ApiaryModal({
  progress,
  initialAction = null,
  onMarkObserved,
  onCompleteHarvest,
  onClose,
}: ApiaryModalProps) {
  const canHarvest = Boolean(progress.completedTasks['A05']) && !progress.apiary.harvestCompleted;
  const [harvestStep, setHarvestStep] = useState<'overview' | 'frame' | 'extract' | 'label'>(
    initialAction === 'harvest' && canHarvest ? 'frame' : 'overview',
  );
  const [extractPct, setExtractPct] = useState(0);
  const [chosenLabel, setChosenLabel] = useState<HoneyJar['labelId']>('premier_rucher');
  const [justObserved, setJustObserved] = useState(false);

  const colonyStatus = progress.apiary.colonyObserved
    ? 'Observée · Active et calme'
    : progress.completedTasks['A04']
      ? 'Prête à être observée sur la planche d’envol'
      : 'Installation récente';
  const floraStatus = progress.completedTasks['A02']
    ? 'Abondantes (partagées avec bourdons et osmies)'
    : 'À enrichir autour du rucher';
  const harvestStatus = progress.apiary.harvestCompleted
    ? 'Première récolte réalisée (réserve laissée)'
    : progress.completedTasks['A05']
      ? 'Prête pour une petite récolte'
      : 'En préparation (tâches A04–A05)';

  const handleStartObserve = () => {
    sound.discover();
    onMarkObserved();
    setJustObserved(true);
  };

  const handleTapFrame = () => {
    sound.harvest();
    setHarvestStep('extract');
    setExtractPct(35);
  };

  const handleAdvanceExtract = () => {
    sound.harvest();
    setExtractPct((prev) => {
      const next = Math.min(100, prev + 35);
      if (next >= 100) {
        setTimeout(() => setHarvestStep('label'), 220);
      }
      return next;
    });
  };

  const handleFinishJar = () => {
    if (!canHarvest) {
      setHarvestStep('overview');
      return;
    }
    const meta = LABELS.find((l) => l.id === chosenLabel) ?? LABELS[0];
    sound.victory();
    onCompleteHarvest(chosenLabel, `Miel · ${meta.title}`);
    setHarvestStep('overview');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Le petit rucher"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/65"
    >
      <div className="game-panel w-full max-w-lg max-h-[90vh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header with Noé */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <div className="flex items-center gap-3">
            <img
              src={GENERATED_IMAGES.portraitNoe}
              alt="Noé l’apiculteur"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border-2 border-[#A56B35] shrink-0"
            />
            <div>
              <h2 className="font-display font-extrabold text-xl text-[#2D241B]">Le petit rucher</h2>
              <p className="text-xs font-semibold text-[#6B421F]">
                Colonie gérée d’Apis mellifera · Avec Noé
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le petit rucher"
            className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {harvestStep === 'overview' && (
            <>
              {/* Highlighted observation prompt when opened from A04 */}
              {initialAction === 'observe' && !progress.apiary.colonyObserved && progress.completedTasks['A03'] && (
                <div className="rounded-2xl p-3.5 bg-[#EEF7E6] border-2 border-[#87BA48] text-xs font-semibold text-[#214F32]">
                  Noé t’invite à observer calmement le va-et-vient des butineuses sur la planche d’envol avant la première récolte.
                </div>
              )}

              {justObserved && (
                <div className="rounded-2xl p-3.5 bg-[#EEF7E6] border-2 border-[#87BA48] text-xs font-bold text-[#214F32] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#246A43] shrink-0" />
                  <span>Observation enregistrée : les butineuses rapportent un pollen abondant et la colonie est sereine.</span>
                </div>
              )}

              {/* Exactly 3 accessible qualitative indicators per Section 13 */}
              <div className="grid grid-cols-1 gap-2.5">
                <div className="rounded-2xl p-3.5 bg-[#FFFDF5] border border-[#E2C896] flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-[#D99322] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#7A4B1E]">Activité de la colonie</div>
                    <div className="text-sm font-extrabold text-[#2D241B]">{colonyStatus}</div>
                  </div>
                </div>

                <div className="rounded-2xl p-3.5 bg-[#FFFDF5] border border-[#E2C896] flex items-center gap-3">
                  <Flower2 className="w-5 h-5 text-[#246A43] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#7A4B1E]">Floraisons disponibles</div>
                    <div className="text-sm font-extrabold text-[#2D241B]">{floraStatus}</div>
                  </div>
                </div>

                <div className="rounded-2xl p-3.5 bg-[#FFFDF5] border border-[#E2C896] flex items-center gap-3">
                  <Droplets className="w-5 h-5 text-[#C57B14] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#7A4B1E]">Récolte</div>
                    <div className="text-sm font-extrabold text-[#2D241B]">{harvestStatus}</div>
                  </div>
                </div>
              </div>

              {/* Action triggers */}
              <div className="flex flex-wrap gap-2.5">
                {!progress.apiary.colonyObserved && progress.completedTasks['A03'] && (
                  <button
                    type="button"
                    onClick={handleStartObserve}
                    className={`${
                      initialAction === 'observe' ? 'btn-game-green' : 'btn-game-cream'
                    } flex-1 py-3 px-4 rounded-2xl text-sm font-extrabold min-h-[48px] cursor-pointer`}
                  >
                    Observer la planche d’envol
                  </button>
                )}

                {canHarvest && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.click();
                      setExtractPct(0);
                      setHarvestStep('frame');
                    }}
                    className="btn-game-gold flex-1 py-3 px-4 rounded-2xl text-sm font-extrabold min-h-[48px] cursor-pointer"
                  >
                    Lancer la première récolte
                  </button>
                )}
              </div>

              {/* Persistent Honey Collection Shelf */}
              <div className="rounded-2xl p-4 bg-[#F5E5C2] border-2 border-[#C8A165]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display font-bold text-base text-[#2D241B]">Étagère à miel</h3>
                  <span className="text-xs font-bold text-[#6B421F] tabular-nums">
                    {progress.apiary.honeyJars.length} pot{progress.apiary.honeyJars.length > 1 ? 's' : ''}
                  </span>
                </div>

                {progress.apiary.honeyJars.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {progress.apiary.honeyJars.map((jar) => {
                      const meta = LABELS.find((l) => l.id === jar.labelId) ?? LABELS[0];
                      return (
                        <div
                          key={jar.id}
                          className="rounded-xl p-3 bg-[#FFFDF5] border border-[#D7B781] flex flex-col items-center text-center"
                        >
                          <HoneyJarIcon
                            className="w-12 h-12"
                            labelColor={meta.labelColor}
                            accentColor={meta.accentColor}
                          />
                          <span className="text-xs font-extrabold text-[#2D241B] mt-1 leading-tight">
                            {jar.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs font-medium text-[#6B421F]">
                    Accomplis les travaux du petit rucher jusqu’à la première récolte pour déposer ton premier pot sur cette étagère.
                  </p>
                )}
              </div>

              <p className="text-xs text-[#594633] leading-relaxed">
                Note de Noé : nous laissons toujours une réserve de miel à la colonie et gardons de nombreuses fleurs pour les bourdons et les osmies sauvages.
              </p>
            </>
          )}

          {/* Mini-interaction Step 1: Tap golden honeycomb frame */}
          {harvestStep === 'frame' && (
            <div className="text-center space-y-4 py-2">
              <h3 className="font-display font-extrabold text-xl text-[#2D241B]">
                1. Choisis le cadre operculé
              </h3>
              <p className="text-sm text-[#594633]">
                Touche le cadre doré prêt pour une récolte douce. Les autres cadres restent en réserve pour les abeilles.
              </p>
              <button
                type="button"
                onClick={handleTapFrame}
                className="mx-auto block w-full max-w-xs p-5 rounded-2xl bg-gradient-to-b from-[#FCE07A] to-[#E6A429] border-4 border-[#8A5414] shadow-lg cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-transform"
              >
                <div className="grid grid-cols-6 gap-1.5 opacity-85 mb-3">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <div key={i} className="h-5 rounded-md bg-[#FFF3B0] border border-[#B87714]" />
                  ))}
                </div>
                <span className="font-display font-extrabold text-base text-[#3A2207]">
                  Toucher ce cadre doré
                </span>
              </button>
            </div>
          )}

          {/* Mini-interaction Step 2: Stylized gentle extraction */}
          {harvestStep === 'extract' && (
            <div className="text-center space-y-4 py-2">
              <h3 className="font-display font-extrabold text-xl text-[#2D241B]">
                2. Extraction douce du miel
              </h3>
              <p className="text-sm text-[#594633]">
                Tourne la manivelle pour remplir ton premier pot (une part reste automatiquement à la colonie).
              </p>
              <div className="w-full h-5 rounded-full bg-[#E5D3AF] border-2 border-[#B38642] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#F4BB42] to-[#E28A1A] transition-all duration-200"
                  style={{ width: `${extractPct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={handleAdvanceExtract}
                className="btn-game-gold px-8 py-3.5 rounded-2xl font-extrabold text-base min-h-[50px] cursor-pointer"
              >
                Tourner l’extracteur ({extractPct}%)
              </button>
            </div>
          )}

          {/* Mini-interaction Step 3: Pick jar label */}
          {harvestStep === 'label' && (
            <div className="text-center space-y-4 py-2">
              <h3 className="font-display font-extrabold text-xl text-[#2D241B]">
                3. Choisis l’étiquette de ton pot
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {LABELS.map((lbl) => {
                  const active = chosenLabel === lbl.id;
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => setChosenLabel(lbl.id)}
                      className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#FFFDF5] border-[#246A43] ring-2 ring-[#87BA48]/50'
                          : 'bg-[#F5E6C8] border-[#C9A671]'
                      }`}
                    >
                      <HoneyJarIcon
                        className="w-12 h-12"
                        labelColor={lbl.labelColor}
                        accentColor={lbl.accentColor}
                      />
                      <span className="text-xs font-extrabold text-[#2D241B] leading-tight">
                        {lbl.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleFinishJar}
                className="btn-game-green w-full py-3.5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 min-h-[50px] cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                Conserver ce pot sur l’étagère
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
