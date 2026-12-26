import { Check, X } from 'lucide-react';
import { GARDEN_SLOTS } from '../data/world';

interface VariantPickerBarProps {
  slotId: string;
  currentVariantId: string;
  onSelectVariant: (slotId: string, variantId: string) => void;
  onClose: () => void;
}

export function VariantPickerBar({
  slotId,
  currentVariantId,
  onSelectVariant,
  onClose,
}: VariantPickerBarProps) {
  const slot = GARDEN_SLOTS.find((s) => s.id === slotId);
  if (!slot || !slot.variants || slot.variants.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-label={`Choisir l’apparence de ${slot.name}`}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md pb-safe"
    >
      <div className="game-panel rounded-3xl p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-display font-bold text-base text-[#2D241B] leading-tight">
              Choisir l’apparence · {slot.name}
            </h3>
            <p className="text-xs font-medium text-[#6B421F]">
              Personnalisation gratuite — modifiable à tout moment par appui long.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Valider et fermer"
            className="btn-game-green w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Check className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {slot.variants.map((v) => {
            const active = v.id === currentVariantId;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVariant(slot.id, v.id)}
                className={`relative rounded-2xl p-2.5 text-left transition-all cursor-pointer border-2 ${
                  active
                    ? 'bg-[#FFFDF5] border-[#246A43] ring-2 ring-[#87BA48]/50'
                    : 'bg-[#F8EBD0] border-[#C9A671] hover:border-[#8C5A2B]'
                }`}
              >
                {/* Palette swatch preview */}
                <div className="flex items-center gap-1 mb-2">
                  {v.palette.map((hex, i) => (
                    <span
                      key={i}
                      className="h-5 flex-1 rounded-md border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="font-bold text-xs text-[#2D241B] leading-tight">{v.name}</div>
                <div className="text-[11px] text-[#6B421F] leading-tight mt-0.5">{v.shortDesc}</div>
                {active && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#246A43] text-white flex items-center justify-center border-2 border-[#FFF7E4]">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-[#6B421F] hover:text-[#2D241B] flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
