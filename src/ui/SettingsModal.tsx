import { useRef, useState } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Sparkles,
  Download,
  Upload,
  Trash2,
  Heart,
  Info,
  Hand,
  Lightbulb,
  Vibrate,
  Gauge,
} from 'lucide-react';
import { GameProgress } from '../core/types';
import { exportProgressJson } from '../persistence/storage';
import { ASSET_MANIFEST } from '../data/assetManifest';
import { haptics } from '../game/haptics';
import { useDialogFocusTrap } from './useDialogFocusTrap';

interface SettingsModalProps {
  progress: GameProgress;
  initialShowBackup?: boolean;
  storageError?: string | null;
  onToggleSound: () => void;
  onToggleReducedMotion: () => void;
  onToggleControlMode: () => void;
  onToggleAutoHints: () => void;
  onToggleHaptics: () => void;
  onToggleLowGraphics: () => void;
  onRefillLivesDemo: () => void;
  onImportSave: (jsonText: string) => { ok: boolean; error?: string };
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  progress,
  initialShowBackup = false,
  storageError = null,
  onToggleSound,
  onToggleReducedMotion,
  onToggleControlMode,
  onToggleAutoHints,
  onToggleHaptics,
  onToggleLowGraphics,
  onRefillLivesDemo,
  onImportSave,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);

  const [showBackup, setShowBackup] = useState(initialShowBackup || Boolean(storageError));
  const [showManifest, setShowManifest] = useState(false);
  const [importText, setImportText] = useState(() =>
    initialShowBackup || storageError ? exportProgressJson(progress) : '',
  );
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const hapticsSupported = haptics.isSupported();

  const handleCopyExport = async () => {
    const json = exportProgressJson(progress);
    setImportText(json);
    try {
      await navigator.clipboard.writeText(json);
      setFeedback({ kind: 'ok', msg: 'Sauvegarde copiée dans le presse-papiers.' });
    } catch {
      setFeedback({ kind: 'ok', msg: 'Sauvegarde affichée ci-dessous : copie le texte.' });
    }
  };

  const handleImport = () => {
    if (!importText.trim()) {
      setFeedback({ kind: 'err', msg: 'Colle d’abord une sauvegarde JSON.' });
      return;
    }
    const res = onImportSave(importText);
    if (res.ok) {
      setFeedback({ kind: 'ok', msg: 'Sauvegarde restaurée avec succès !' });
    } else {
      setFeedback({ kind: 'err', msg: res.error ?? 'Import impossible.' });
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Réglages"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/65"
    >
      <div className="game-panel w-full max-w-md max-h-[90vh] rounded-3xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <h2 className="font-display font-extrabold text-xl text-[#2D241B]">Réglages</h2>
          <button
            type="button"
            data-autofocus="true"
            onClick={onClose}
            aria-label="Fermer les réglages"
            className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {/* Control mode */}
          <button
            type="button"
            data-testid="btn-settings-control-mode"
            onClick={onToggleControlMode}
            className="w-full p-3.5 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-start gap-2.5">
              <Hand className="w-5 h-5 text-[#246A43] mt-0.5 shrink-0" />
              <div>
                <div className="font-bold text-sm text-[#2D241B]">Mode de contrôle du puzzle</div>
                <div className="text-[11px] font-semibold text-[#6B421F]">
                  {progress.settings.controlMode === 'quick'
                    ? 'Glisser pour échanger, toucher pour activer un bonus.'
                    : 'Toucher sélectionne toujours (combine 2 bonus sans glisser).'}
                </div>
              </div>
            </div>
            <span className="text-xs font-extrabold text-[#246A43] shrink-0">
              {progress.settings.controlMode === 'quick' ? 'Rapide' : 'Touchers'}
            </span>
          </button>

          {/* Sound toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            className="w-full p-3.5 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2.5 font-bold text-sm text-[#2D241B]">
              {progress.settings.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-[#246A43]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[#8A5D3B]" />
              )}
              Effets sonores
            </span>
            <span className="text-xs font-extrabold text-[#246A43]">
              {progress.settings.soundEnabled ? 'Activés' : 'Muet'}
            </span>
          </button>

          {/* Auto hints toggle */}
          <button
            type="button"
            onClick={onToggleAutoHints}
            className="w-full p-3.5 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2.5 font-bold text-sm text-[#2D241B]">
              <Lightbulb className="w-5 h-5 text-[#C57B14]" />
              Indices automatiques (après 8 s)
            </span>
            <span className="text-xs font-extrabold text-[#246A43]">
              {progress.settings.autoHintsEnabled ? 'Activés' : 'Désactivés'}
            </span>
          </button>

          {/* Reduced motion toggle */}
          <button
            type="button"
            onClick={onToggleReducedMotion}
            className="w-full p-3.5 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2.5 font-bold text-sm text-[#2D241B]">
              <Sparkles className="w-5 h-5 text-[#A56B35]" />
              Réduire les animations
            </span>
            <span className="text-xs font-extrabold text-[#246A43]">
              {progress.settings.reducedMotion ? 'Activé' : 'Normal'}
            </span>
          </button>

          {/* Low graphics quality */}
          <button
            type="button"
            onClick={onToggleLowGraphics}
            className="w-full p-3.5 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2.5 font-bold text-sm text-[#2D241B]">
              <Gauge className="w-5 h-5 text-[#2D7E87]" />
              Effets visuels allégés
            </span>
            <span className="text-xs font-extrabold text-[#246A43]">
              {progress.settings.lowGraphicsQuality ? 'Allégés' : 'Standard'}
            </span>
          </button>

          {/* Haptics toggle (capability-detected) */}
          <button
            type="button"
            disabled={!hapticsSupported}
            onClick={onToggleHaptics}
            className={`w-full p-3.5 rounded-2xl bg-[#FFFDF5] border-2 border-[#DFC496] flex items-center justify-between ${
              hapticsSupported ? 'cursor-pointer' : 'opacity-65 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2.5 font-bold text-sm text-[#2D241B]">
              <Vibrate className="w-5 h-5 text-[#6B421F]" />
              Vibrations légères
            </span>
            <span className="text-xs font-extrabold text-[#246A43]">
              {!hapticsSupported ? 'Indisponible' : progress.settings.hapticsEnabled ? 'Activées' : 'Désactivées'}
            </span>
          </button>

          {/* Demo life refill */}
          <button
            type="button"
            onClick={onRefillLivesDemo}
            className="btn-game-cream w-full py-3 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
          >
            <Heart className="w-4 h-4 text-[#E53E3E] fill-current" />
            Recharger mes vies — démo ({progress.lives}/{progress.maxLives})
          </button>

          {/* Export / Import Save */}
          <div className="rounded-2xl p-3.5 bg-[#FFFDF5] border-2 border-[#DFC496] space-y-2.5">
            <button
              type="button"
              onClick={() => setShowBackup((b) => !b)}
              className="w-full flex items-center justify-between font-bold text-sm text-[#2D241B] cursor-pointer"
            >
              <span>Sauvegarde locale (Exporter / Importer)</span>
              <span className="text-xs text-[#6B421F]">{showBackup ? 'Masquer' : 'Ouvrir'}</span>
            </button>

            {showBackup && (
              <div className="space-y-2 pt-1">
                {storageError && (
                  <div className="p-2.5 rounded-xl bg-[#FDECE8] border border-[#ED765C] text-xs font-bold text-[#7A2012]">
                    {storageError} Copie ce JSON pour conserver ta progression en mémoire.
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyExport}
                    className="btn-game-cream py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Exporter
                  </button>
                  <button
                    type="button"
                    onClick={handleImport}
                    className="btn-game-gold py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Importer
                  </button>
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={4}
                  aria-label="Données JSON de sauvegarde"
                  placeholder="Colle ici une sauvegarde JSON exportée..."
                  className="w-full rounded-xl p-2 text-xs font-mono bg-[#FAF3E3] border border-[#C9A671] text-[#2D241B]"
                />
                {feedback && (
                  <p className={`text-xs font-bold ${feedback.kind === 'ok' ? 'text-[#246A43]' : 'text-[#C94A32]'}`}>
                    {feedback.msg}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Asset provenance manifest */}
          <div className="rounded-2xl p-3.5 bg-[#FFFDF5] border-2 border-[#DFC496] space-y-2">
            <button
              type="button"
              onClick={() => setShowManifest((m) => !m)}
              className="w-full flex items-center justify-between font-bold text-sm text-[#2D241B] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[#246A43]" />
                Provenance des assets & sources
              </span>
              <span className="text-xs text-[#6B421F]">{showManifest ? 'Masquer' : 'Voir'}</span>
            </button>

            {showManifest && (
              <div className="space-y-1.5 pt-1 max-h-40 overflow-y-auto text-[11px] text-[#594633]">
                {ASSET_MANIFEST.map((a) => (
                  <div key={a.id} className="p-2 rounded-lg bg-[#FAF3E3] border border-[#E5D3AF]">
                    <div className="font-bold text-[#2D241B]">{a.id}</div>
                    <div>{a.role}</div>
                    <div className="opacity-80">
                      {a.license} · {a.dimensions}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Explicit confirmation reset */}
          <div className="pt-2 border-t border-[#E5D3AF]">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold text-[#B83B28] hover:bg-[#FCE8E4] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Réinitialiser ma progression
              </button>
            ) : (
              <div className="rounded-2xl p-3.5 bg-[#FDECE8] border-2 border-[#ED765C] space-y-2.5 text-center">
                <p className="text-xs font-bold text-[#7A2012]">
                  Confirmer la remise à zéro complète du jardin, des étoiles et du Biodex ?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="btn-game-cream py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetSave();
                    }}
                    className="btn-game-coral py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                  >
                    Oui, réinitialiser
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
