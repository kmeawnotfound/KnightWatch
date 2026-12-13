import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";

interface MagneticButtonProps {
  children: ReactNode;
  radius?: number;
  className?: string;
  cursorLabel?: string;
}

/**
 * Cursor-following magnetic wrapper within a 24px radius using Framer Motion springs,
 * plus an expanding border ripple pulse on pointer click.
 */
export function MagneticButton({
  children,
  radius = 24,
  className = "",
  cursorLabel = "SCAN",
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const [ripples, setRipples] = useState<number[]>([]);

  const x = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.4 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.fx === "reduced"
    ) {
      return;
    }
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxOffset = Math.min(24, radius);
    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, dx * 0.34));
    const clampedY = Math.max(-maxOffset, Math.min(maxOffset, dy * 0.34));
    rawX.set(clampedX);
    rawY.set(clampedY);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const triggerRipple = () => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.fx === "reduced"
    ) {
      return;
    }
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), id]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item !== id));
    }, 550);
  };

  return (
    <motion.div
      ref={ref}
      data-cursor={cursorLabel}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={triggerRipple}
      className={`relative inline-block ${className}`}
    >
      {children}
      <AnimatePresence>
        {ripples.map((id) => (
          <motion.span
            key={id}
            aria-hidden="true"
            initial={{ opacity: 0.85, scale: 0.96 }}
            animate={{ opacity: 0, scale: 1.38 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 rounded-full border border-primary"
          />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
