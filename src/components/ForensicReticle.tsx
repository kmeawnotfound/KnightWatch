import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

interface ForensicReticleProps {
  disabled?: boolean;
}

interface TrailDot {
  id: number;
  x: number;
  y: number;
}

/**
 * Desktop-only tactical dual-ring reticle cursor:
 * - Inner + pinpoint + lagging outer ring
 * - Morphs into [  ] corner brackets + micro label over interactive targets
 * - Emits a fading 6-dot phosphor trail on fast cursor sweeps
 */
export function ForensicReticle({ disabled = false }: ForensicReticleProps) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hiddenNativeZone, setHiddenNativeZone] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [trail, setTrail] = useState<TrailDot[]>([]);

  const px = useMotionValue(-100);
  const py = useMotionValue(-100);
  const ringX = useSpring(px, { stiffness: 360, damping: 28, mass: 0.35 });
  const ringY = useSpring(py, { stiffness: 360, damping: 28, mass: 0.35 });

  const lastTrailRef = useRef({ x: 0, y: 0, t: 0 });

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const active = finePointer && !reduced && !disabled;
    setEnabled(active);
    document.documentElement.classList.toggle("has-reticle", active);
    return () => {
      document.documentElement.classList.remove("has-reticle");
    };
  }, [disabled]);

  useEffect(() => {
    if (!enabled) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      setVisible(true);
      px.set(e.clientX);
      py.set(e.clientY);

      const target = e.target as HTMLElement | null;
      const inInput = Boolean(
        target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog']"),
      );
      setHiddenNativeZone(inInput);

      const cursorEl = target?.closest<HTMLElement>("[data-cursor]");
      const interactiveEl = target?.closest<HTMLElement>("button, a, [role='tab']");
      if (inInput) {
        setHoverLabel(null);
      } else if (cursorEl?.dataset.cursor) {
        setHoverLabel(cursorEl.dataset.cursor);
      } else if (interactiveEl) {
        setHoverLabel("SELECT");
      } else {
        setHoverLabel(null);
      }

      // Emit phosphor dot on fast sweeps
      const now = performance.now();
      const dist = Math.hypot(
        e.clientX - lastTrailRef.current.x,
        e.clientY - lastTrailRef.current.y,
      );
      if (dist > 26 && now - lastTrailRef.current.t > 28) {
        lastTrailRef.current = { x: e.clientX, y: e.clientY, t: now };
        const dotId = now + Math.random();
        setTrail((prev) => [...prev.slice(-5), { id: dotId, x: e.clientX, y: e.clientY }]);
        window.setTimeout(() => {
          setTrail((prev) => prev.filter((d) => d.id !== dotId));
        }, 320);
      }
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled, px, py]);

  if (!enabled || !visible || hiddenNativeZone) return null;

  const isBracket = Boolean(hoverLabel);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]">
      {/* 6-dot fast-sweep phosphor trail */}
      {trail.map((dot, idx) => (
        <span
          key={dot.id}
          className="fixed h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary transition-opacity duration-300"
          style={{
            left: dot.x,
            top: dot.y,
            opacity: ((idx + 1) / trail.length) * 0.45,
          }}
        />
      ))}

      {/* Inner + pinpoint */}
      <motion.div
        style={{ x: px, y: py }}
        className="fixed -translate-x-1/2 -translate-y-1/2 text-[11px] font-mono leading-none text-primary font-bold"
      >
        +
      </motion.div>

      {/* Outer trailing ring / bracket morph */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        className="fixed -translate-x-1/2 -translate-y-1/2 flex items-center"
      >
        <div
          className={`transition-all duration-150 ${
            isBracket
              ? "h-8 w-8 border-x-2 border-primary/80 rounded-[3px] bg-primary/[0.04]"
              : "h-7 w-7 rounded-full border border-[var(--signal-teal)]/55"
          }`}
        />
        {hoverLabel && (
          <span className="ml-2 rounded bg-[#050507]/90 border border-white/10 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-primary whitespace-nowrap">
            {hoverLabel}
          </span>
        )}
      </motion.div>
    </div>
  );
}
