import { motion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * The shared dialog chrome, specs/10: a darkened scrim, a gilt-ringed parchment card, and a
 * header band (oxblood for the two blocking dialogs, gilt for game over). Also the shared
 * behaviour every dialog here needs and none of them had: `role="dialog"`/`aria-modal`, initial
 * focus landing inside the dialog rather than staying on whatever was focused on the board
 * behind it, and a focus trap so Tab can't leave the dialog while it's open. `blocking` dialogs
 * (discard, noble choice) are required game actions with no way to cancel, so there is
 * deliberately no Esc handler here at all - not even one that's disabled - rather than wiring one
 * up and then suppressing it, which is a strictly worse way to express "this can't be skipped."
 */
export function DialogShell({
  labelId,
  tone,
  header,
  maxWidthClassName = "max-w-md",
  onClose,
  children,
}: {
  readonly labelId: string;
  readonly tone: "urgent" | "gilt-rule";
  /** The header band's own content (icon + text). Omit entirely for a bare gilt top rule. */
  readonly header?: ReactNode;
  readonly maxWidthClassName?: string;
  /** Renders a dismiss button top-right when provided. Omit for the blocking dialogs (discard,
   *  noble choice) - those are required actions with no way to cancel, same reasoning as the
   *  missing Esc handler above. */
  readonly onClose?: () => void;
  readonly children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = dialogRef.current;
    if (node === null) return;
    const first = node.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    function onKeyDown(e: KeyboardEvent): void {
      if (e.key !== "Tab" || node === null) return;
      const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    node.addEventListener("keydown", onKeyDown);
    return () => node.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      // `position`/`zIndex` inline, not as `fixed`/`z-30` classes: this is rendered as a direct
      // child of `.board-screen`, whose own `.board-screen > *` rule (styles.css) sets
      // `position: relative; z-index: 1` at the same specificity as those Tailwind utilities -
      // whichever happens to come later in the compiled stylesheet wins, so this silently
      // rendered in normal document flow (shoved below the board, not overlaying it) depending
      // on build/HMR state rather than consistently. The same gotcha, and the same fix, as the
      // floating turn banner in ActionPrompt.tsx.
      className="flex items-center justify-center p-4"
      style={{ position: "fixed", inset: 0, zIndex: 30, background: "rgba(12, 6, 3, 0.55)" }}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        initial={{ opacity: 0, scale: 0.92, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`w-full ${maxWidthClassName} overflow-hidden rounded-[14px]`}
        style={{ boxShadow: "0 0 0 2px var(--gilt-hi), var(--parchment-edge), 0 25px 60px rgba(0, 0, 0, 0.6)" }}
      >
        {tone === "urgent" ? (
          <div className="ch-label flex items-center gap-1.5 bg-[var(--oxblood)] px-4 py-1.5 text-xs text-[var(--cream)]">
            <span aria-hidden="true">⚠</span>
            {header}
          </div>
        ) : (
          <div className="h-[3px] bg-[var(--gilt-hi)]" aria-hidden="true" />
        )}
        <div className="relative">
          {onClose !== undefined && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="ch-label absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full text-sm text-[var(--ink)]/60 hover:bg-[var(--ink)]/10 hover:text-[var(--ink)]"
            >
              ✕
            </button>
          )}
          <div className="parchment-surface ch-body p-4">{children}</div>
        </div>
      </motion.div>
    </motion.div>
  );
}
