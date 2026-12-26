import { RefObject, useEffect } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

/**
 * Traps keyboard Tab / Shift+Tab inside an open dialog, moves initial focus
 * to `[data-autofocus]` or the first focusable control, and restores prior focus on close.
 */
export function useDialogFocusTrap(
  dialogRef: RefObject<HTMLElement | null>,
  onEscape?: () => void,
) {
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;

    const rafId = window.requestAnimationFrame(() => {
      if (!dialogRef.current) return;
      const auto = dialogRef.current.querySelector<HTMLElement>('[data-autofocus="true"]');
      const focusables = getFocusableElements(dialogRef.current);
      const target = auto ?? focusables[0] ?? dialogRef.current;
      target?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      const container = dialogRef.current;
      if (!container) return;

      if (e.key === 'Escape' && onEscape) {
        e.preventDefault();
        e.stopPropagation();
        onEscape();
        return;
      }

      if (e.key !== 'Tab') return;
      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || !container.contains(active) || active === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (!active || !container.contains(active) || active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (previouslyFocused && previouslyFocused.isConnected && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [dialogRef, onEscape]);
}
