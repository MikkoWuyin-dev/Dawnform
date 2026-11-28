import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@heroui/react";

/**
 * Sheet — edge panel with three things the OSS build usually gets wrong:
 *
 *  1. **Snap points.** A bottom sheet opens at `snapPoints[initialSnap]` and resizes
 *     between points while dragging; on release it snaps to the nearest one.
 *  2. **Drag-to-dismiss.** Dragged below 60% of the shortest snap (or flicked down)
 *     it closes. Dragging *up* grows it to the next snap point.
 *  3. **Nesting.** Sheets share a module-level stack, so Escape only closes the
 *     top-most layer and body scroll is released when the last one closes.
 *
 * Renders through a portal so a transformed ancestor can't trap the fixed panel.
 */

const openSheets: string[] = [];
let scrollLocks = 0;

function lockScroll() {
  if (scrollLocks === 0) {
    const { overflow, paddingRight } = document.body.style;
    document.body.dataset.sheetOverflow = overflow || "";
    document.body.dataset.sheetPadding = paddingRight || "";
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
  }
  scrollLocks += 1;
}

function unlockScroll() {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) {
    document.body.style.overflow = document.body.dataset.sheetOverflow ?? "";
    document.body.style.paddingRight = document.body.dataset.sheetPadding ?? "";
  }
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** "auto" = right panel on desktop, bottom sheet on phones. */
  side?: "auto" | "right" | "bottom" | "left";
  /** Replaces the default header (title + close) — used by the nav drawer. */
  header?: ReactNode;
  /** Fractions of viewport height, smallest first. */
  snapPoints?: number[];
  initialSnap?: number;
  nested?: boolean;
};

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  side = "auto",
  header,
  snapPoints = [0.5, 0.92],
  initialSnap = 0,
  nested = false,
}: SheetProps) {
  const id = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const gesture = useRef({ startHeight: 0, startY: 0, lastY: 0, lastT: 0, velocity: 0 });

  const [isPhone, setIsPhone] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches,
  );
  const [snapIndex, setSnapIndex] = useState(initialSnap);
  const [dragH, setDragH] = useState<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const placement: "right" | "bottom" | "left" =
    side === "auto" ? (isPhone ? "bottom" : "right") : side;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = () => setIsPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  /* stack + scroll lock */
  useEffect(() => {
    if (!open) return;
    openSheets.push(id);
    lockScroll();
    return () => {
      const i = openSheets.lastIndexOf(id);
      if (i >= 0) openSheets.splice(i, 1);
      unlockScroll();
    };
  }, [open, id]);

  /* escape (top-most layer only) + focus trap */
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (openSheets[openSheets.length - 1] === id) onOpenChange(false);
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.offsetParent !== null,
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, id, onOpenChange]);

  /* focus in on open, restore on close */
  useEffect(() => {
    if (!open) return;
    restoreFocus.current = document.activeElement as HTMLElement | null;
    // Move focus in synchronously. The panel is already in the DOM when this
    // effect runs. A delayed move (0.2.0 used a 60 ms timer) could land after the
    // user, or a test, had already focused something inside the sheet, and pull
    // focus back to the first control.
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      const first = panel.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? panel).focus();
    }
    return () => {
      restoreFocus.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  /* ---------------------------- drag handling ---------------------------- */
  const viewportH = window.innerHeight;
  const snapHeights = snapPoints.map((p) => Math.round(p * viewportH));
  const height = snapHeights[Math.min(snapIndex, snapHeights.length - 1)];

  const vertical = placement === "bottom";

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    gesture.current = {
      startHeight: height,
      startY: vertical ? e.clientY : e.clientX,
      lastY: vertical ? e.clientY : e.clientX,
      lastT: performance.now(),
      velocity: 0,
    };
    setDragging(true);
    if (vertical) setDragH(height);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const pos = vertical ? e.clientY : e.clientX;
    const now = performance.now();
    const dt = now - gesture.current.lastT;
    if (dt > 0) gesture.current.velocity = (pos - gesture.current.lastY) / dt;
    gesture.current.lastY = pos;
    gesture.current.lastT = now;

    const delta = pos - gesture.current.startY;

    if (vertical) {
      // Signed: dragging up grows the sheet, dragging down shrinks it.
      const next = Math.min(Math.max(gesture.current.startHeight - delta, 96), viewportH * 0.96);
      setDragH(next);
    } else {
      // Only travel toward the edge the sheet is anchored to can dismiss it.
      setDragX(Math.max(0, placement === "left" ? -delta : delta));
    }
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    const velocity = gesture.current.velocity;

    if (vertical) {
      const current = dragH ?? height;
      const smallest = snapHeights[0];
      if (velocity > 0.55 || current < smallest * 0.6) {
        setDragH(null);
        onOpenChange(false);
        return;
      }
      let next = 0;
      snapHeights.forEach((h, i) => {
        if (Math.abs(h - current) < Math.abs(snapHeights[next] - current)) next = i;
      });
      setSnapIndex(next);
      setDragH(null);
      return;
    }

    // Horizontal: dismiss past 35% of the panel width, or on a fast flick toward the edge.
    const width = panelRef.current?.offsetWidth ?? 320;
    const flicked = placement === "left" ? velocity < -0.5 : velocity > 0.5;
    if (flicked || dragX > width * 0.35) {
      setDragX(0);
      onOpenChange(false);
      return;
    }
    setDragX(0);
  };

  const panelStyle: React.CSSProperties =
    placement === "bottom"
      ? {
          height: dragH ?? height,
          transition: dragging ? "none" : "height 260ms cubic-bezier(0.32,0.72,0,1)",
          borderTopLeftRadius: "calc(var(--radius) * 1.5)",
          borderTopRightRadius: "calc(var(--radius) * 1.5)",
        }
      : {
          transform: dragX ? `translateX(${placement === "left" ? -dragX : dragX}px)` : undefined,
          transition: dragging ? "none" : "transform 240ms cubic-bezier(0.32,0.72,0,1)",
        };

  return createPortal(
    <div
      className="fixed inset-0"
      style={{ zIndex: nested ? 60 : 50 }}
      data-sheet-layer={nested ? "nested" : "root"}
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
        aria-hidden
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={panelStyle}
        className={[
          "card-surface absolute flex flex-col overflow-hidden border border-border bg-surface shadow-2xl outline-none",
          placement === "bottom"
            ? "inset-x-0 bottom-0"
            : placement === "left"
              ? "inset-y-0 left-0 w-[min(19rem,86vw)] rounded-r-2xl"
              : nested
                ? "inset-y-3 right-3 w-[min(26rem,calc(100vw-1.5rem))] rounded-2xl"
                : "inset-y-0 right-0 w-[min(30rem,100vw)] rounded-l-2xl",
        ].join(" ")}
      >
        {placement === "bottom" && (
          <div
            data-sheet-handle=""
            className="flex shrink-0 cursor-grab touch-none justify-center py-2 active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            aria-hidden
          >
            <span className="h-1.5 w-10 rounded-full bg-foreground/25" />
          </div>
        )}

        {header ? (
          <div
            className="shrink-0 touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {header}
          </div>
        ) : (
          <header
            className="flex shrink-0 touch-none items-start justify-between gap-3 border-b border-border/70 px-4 pb-3 pt-1 sm:px-5"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="min-w-0">
              <h2 id={`${id}-title`} className="text-sm font-semibold tracking-tight">
                {title}
              </h2>
              {description && <p className="text-xs text-muted">{description}</p>}
            </div>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Close sheet"
              onPress={() => onOpenChange(false)}
            >
              <X className="size-4" />
            </Button>
          </header>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>

        {footer && <footer className="border-t border-border/70 px-4 py-3 sm:px-5">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
