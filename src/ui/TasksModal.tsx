import { useRef, useState } from 'react';
import { X, MapPin, Hammer, CheckCircle2, Play, Check } from 'lucide-react';
import { GameProgress, TaskDefinition } from '../core/types';
import { GARDEN_SLOTS, TASKS, ZONES } from '../data/world';
import { getAvailableTasks, isChapterOneComplete } from '../core/progression';
import { StarIcon } from '../assets/uiIcons';
import { GENERATED_IMAGES } from '../data/assetManifest';
import { useDialogFocusTrap } from './useDialogFocusTrap';

interface TasksModalProps {
  progress: GameProgress;
  highlightedTaskId: string | null;
  onFocusSlot: (slotId: string) => void;
  onCompleteTask: (taskId: string, chosenVariantId?: string) => void;
  onGoPlayLevel: (targetTaskId: string) => void;
  onOpenApiary: () => void;
  onClose: () => void;
}

export function TasksModal({
  progress,
  highlightedTaskId,
  onFocusSlot,
  onCompleteTask,
  onGoPlayLevel,
  onOpenApiary,
  onClose,
}: TasksModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(dialogRef, onClose);

  const [confirmingTaskId, setConfirmingTaskId] = useState<string | null>(null);
  const [selectedVariantByTask, setSelectedVariantByTask] = useState<Record<string, string>>({});
  const [submittingTaskId, setSubmittingTaskId] = useState<string | null>(null);

  const availableTasks = getAvailableTasks(progress);
  const completedCount = Object.keys(progress.completedTasks).length;
  const totalTasks = TASKS.length;
  const pct = Math.round((completedCount / totalTasks) * 100);

  const currentZone =
    availableTasks[0]
      ? ZONES.find((z) => z.id === availableTasks[0].zoneId)
      : ZONES[ZONES.length - 1];

  const handleOpenConfirm = (task: TaskDefinition) => {
    const slot = GARDEN_SLOTS.find((s) => s.id === task.slotId);
    if (slot?.variants && slot.variants.length > 0 && !selectedVariantByTask[task.id]) {
      const defaultVar = progress.slotVariants[slot.id] ?? slot.variants[0].id;
      setSelectedVariantByTask((prev) => ({ ...prev, [task.id]: defaultVar }));
    }
    setConfirmingTaskId(task.id);
  };

  const handleConfirmSpend = (task: TaskDefinition) => {
    if (submittingTaskId === task.id) return;
    setSubmittingTaskId(task.id);
    const chosenVariant = selectedVariantByTask[task.id];
    onCompleteTask(task.id, chosenVariant);
  };

  const renderTaskCard = (task: TaskDefinition) => {
    const slot = GARDEN_SLOTS.find((s) => s.id === task.slotId);
    const canAfford = progress.stars >= task.starCost;
    const missingStars = Math.max(0, task.starCost - progress.stars);
    const remainingAfter = Math.max(0, progress.stars - task.starCost);
    const isHighlighted = highlightedTaskId === task.id;
    const isConfirming = confirmingTaskId === task.id;
    const variants = slot?.variants ?? [];
    const hasVariants = variants.length > 0;
    const activeVariantId =
      selectedVariantByTask[task.id] ?? progress.slotVariants[task.slotId] ?? variants[0]?.id;

    return (
      <div
        key={task.id}
        data-testid={`task-card-${task.id}`}
        className={`rounded-2xl p-4 border-2 transition-colors ${
          isConfirming
            ? 'bg-[#FFFDF4] border-[#246A43] shadow-md ring-2 ring-[#87BA48]/35'
            : isHighlighted
              ? 'bg-[#FFFDF5] border-[#246A43] shadow-md'
              : 'bg-[#FFFBF0] border-[#D8BE94]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-[#7A4B1E]">
              <span>{ZONES.find((z) => z.id === task.zoneId)?.name}</span>
              {slot && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{slot.name}</span>
                </>
              )}
              {hasVariants && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#246A43]">3 apparences au choix</span>
                </>
              )}
            </div>
            <h3 className="font-display font-bold text-lg text-[#2D241B] leading-snug mt-0.5">
              {task.title}
            </h3>
            <p className="text-sm text-[#594633] mt-1 leading-snug">{task.shortSummary}</p>
          </div>

          <div className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF1D0] border border-[#C99642]">
            <StarIcon className="w-4 h-4" />
            <span className="font-extrabold text-sm text-[#4A2C0A] tabular-nums">{task.starCost}</span>
          </div>
        </div>

        {/* Explicit voluntary spend confirmation panel */}
        {isConfirming && canAfford ? (
          <div
            data-testid={`task-confirm-panel-${task.id}`}
            className="mt-3.5 rounded-2xl p-3.5 bg-[#F5F9EE] border-2 border-[#6EA33E] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#214B2F]">
              <span>Coût de l’aménagement : −{task.starCost} ★</span>
              <span className="tabular-nums text-[#4E693F]">
                Solde : {progress.stars} ★ → {remainingAfter} ★
              </span>
            </div>

            {hasVariants && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-[#3B5432]">
                  Choisis l’apparence (modifiable ensuite au jardin) :
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {variants.map((v) => {
                    const chosen = activeVariantId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        data-testid={`task-variant-${task.id}-${v.id}`}
                        aria-pressed={chosen}
                        onClick={() =>
                          setSelectedVariantByTask((prev) => ({ ...prev, [task.id]: v.id }))
                        }
                        className={`rounded-xl px-2 py-2 border-2 text-left flex items-center gap-1.5 cursor-pointer transition-colors min-h-[42px] ${
                          chosen
                            ? 'bg-[#FFFDF5] border-[#246A43] text-[#1D482B] shadow-xs'
                            : 'bg-[#FFFDF5]/70 border-[#D8BE94] text-[#594633] hover:bg-[#FFFDF5]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-[#5A3918]/40 shrink-0 flex items-center justify-center"
                          style={{ backgroundColor: v.palette[0] }}
                        >
                          {chosen && <Check className="w-2.5 h-2.5 text-white drop-shadow" />}
                        </span>
                        <span className="text-[11px] font-bold leading-tight">{v.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                data-testid="btn-cancel-task-spend"
                onClick={() => setConfirmingTaskId(null)}
                className="btn-game-cream px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold min-h-[44px] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                data-testid="btn-confirm-task-spend"
                disabled={submittingTaskId === task.id}
                onClick={() => handleConfirmSpend(task)}
                className="btn-game-green px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 min-h-[44px] cursor-pointer"
              >
                <Hammer className="w-4 h-4" />
                Confirmer (−{task.starCost} ★)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onFocusSlot(task.slotId)}
              className="btn-game-cream px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-[#246A43]" />
              Localiser
            </button>

            {canAfford ? (
              <button
                type="button"
                data-testid={`btn-start-task-${task.id}`}
                onClick={() => handleOpenConfirm(task)}
                className="btn-game-green px-5 py-2 rounded-xl text-sm font-extrabold flex items-center gap-2 min-h-[44px] cursor-pointer whitespace-nowrap"
              >
                <Hammer className="w-4 h-4" />
                Aménager
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <span className="text-[11px] font-bold text-[#8A4A1C] tabular-nums">
                  Manque {missingStars} ★
                </span>
                <button
                  type="button"
                  data-testid={`btn-play-for-${task.id}`}
                  onClick={() => onGoPlayLevel(task.id)}
                  className="btn-game-gold px-4 py-2 rounded-xl text-sm font-extrabold flex items-center gap-1.5 min-h-[44px] cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Jouer pour gagner une étoile
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Carnet de travaux"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/60 animate-backdrop-in"
    >
      <div className="game-panel w-full max-w-lg max-h-[88vh] rounded-3xl flex flex-col overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-[#DFC496] bg-[#F8E7C2]">
          <div className="flex items-center gap-3">
            <img
              src={GENERATED_IMAGES.portraitLina}
              alt="Lina"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border-2 border-[#A56B35] shrink-0"
            />
            <div>
              <h2 className="font-display font-extrabold text-xl text-[#2D241B] leading-tight">
                Carnet de travaux
              </h2>
              <p className="text-xs font-semibold text-[#6B421F]">
                Chapitre 1 · {currentZone?.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-autofocus="true"
            onClick={onClose}
            aria-label="Fermer le carnet de travaux"
            className="btn-game-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chapter progress strip */}
        <div className="px-5 py-3 bg-[#FFF8E8] border-b border-[#E7D4AF]">
          <div className="flex items-center justify-between text-xs font-bold text-[#5E3A18] mb-1.5">
            <span>Progression du chapitre</span>
            <span className="tabular-nums">
              {completedCount}/{totalTasks} travaux · {progress.stars} ★ disponibles
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-[#E5D3AF] overflow-hidden border border-[#C9A86E]">
            <div
              className="h-full bg-gradient-to-r from-[#87BA48] to-[#246A43] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Task list */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {availableTasks.length > 0 ? (
            availableTasks.map(renderTaskCard)
          ) : isChapterOneComplete(progress) ? (
            <div className="rounded-2xl p-6 bg-[#FFFBF0] border-2 border-[#87BA48] text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#246A43] mx-auto" />
              <h3 className="font-display font-bold text-xl text-[#2D241B]">
                Chapitre 1 accompli !
              </h3>
              <p className="text-sm text-[#594633]">
                Tous les travaux et la première récolte sont terminés. Tu peux continuer à observer les 12 espèces du Biodex, personnaliser tes aménagements ou visiter ton petit rucher.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl p-6 bg-[#FFFBF0] border-2 border-[#F4BB42] text-center space-y-3">
              <h3 className="font-display font-bold text-xl text-[#2D241B]">
                Dernière étape : la première récolte
              </h3>
              <p className="text-sm text-[#594633]">
                La table de récolte est prête. Ouvre le petit rucher pour extraire un cadre et conserver ton premier pot de miel sur l’étagère.
              </p>
              <button
                type="button"
                onClick={onOpenApiary}
                className="btn-game-gold px-5 py-2.5 rounded-xl text-sm font-extrabold min-h-[44px] cursor-pointer"
              >
                Ouvrir le petit rucher
              </button>
            </div>
          )}

          {/* Completed tasks summary */}
          {completedCount > 0 && (
            <div className="pt-2">
              <h4 className="text-xs font-bold text-[#7A4B1E] mb-2">
                Travaux réalisés ({completedCount})
              </h4>
              <div className="space-y-1.5">
                {TASKS.filter((t) => progress.completedTasks[t.id]).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F4E6C6]/70 text-xs font-semibold text-[#4D3926]"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#246A43] shrink-0" />
                      {t.title}
                    </span>
                    <span className="text-[#7A4B1E] tabular-nums">{t.starCost} ★</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
