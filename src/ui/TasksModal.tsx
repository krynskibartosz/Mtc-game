import { X, MapPin, Hammer, CheckCircle2, Play } from 'lucide-react';
import { GameProgress, TaskDefinition } from '../core/types';
import { GARDEN_SLOTS, TASKS, ZONES } from '../data/world';
import { getAvailableTasks, isChapterOneComplete } from '../core/progression';
import { StarIcon } from '../assets/uiIcons';
import { GENERATED_IMAGES } from '../data/assetManifest';

interface TasksModalProps {
  progress: GameProgress;
  highlightedTaskId: string | null;
  onFocusSlot: (slotId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onGoPlayLevel: () => void;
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
  const availableTasks = getAvailableTasks(progress);
  const completedCount = Object.keys(progress.completedTasks).length;
  const totalTasks = TASKS.length;
  const pct = Math.round((completedCount / totalTasks) * 100);

  const currentZone =
    availableTasks[0]
      ? ZONES.find((z) => z.id === availableTasks[0].zoneId)
      : ZONES[ZONES.length - 1];

  const renderTaskCard = (task: TaskDefinition) => {
    const slot = GARDEN_SLOTS.find((s) => s.id === task.slotId);
    const canAfford = progress.stars >= task.starCost;
    const isHighlighted = highlightedTaskId === task.id;
    const hasVariants = Boolean(slot?.variants && slot.variants.length > 0);

    return (
      <div
        key={task.id}
        className={`rounded-2xl p-4 border-2 transition-colors ${
          isHighlighted
            ? 'bg-[#FFFDF5] border-[#246A43] shadow-md'
            : 'bg-[#FFFBF0] border-[#D8BE94]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-[#7A4B1E]">
              <span>{ZONES.find((z) => z.id === task.zoneId)?.name}</span>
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
              onClick={() => onCompleteTask(task.id)}
              className="btn-game-green px-5 py-2 rounded-xl text-sm font-extrabold flex items-center gap-2 min-h-[44px] cursor-pointer whitespace-nowrap"
            >
              <Hammer className="w-4 h-4" />
              Aménager
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoPlayLevel}
              className="btn-game-gold px-4 py-2 rounded-xl text-sm font-extrabold flex items-center gap-1.5 min-h-[44px] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Jouer pour gagner une étoile
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carnet de travaux"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#142316]/60"
    >
      <div className="game-panel w-full max-w-lg max-h-[88vh] rounded-3xl flex flex-col overflow-hidden">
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
