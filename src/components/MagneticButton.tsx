import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

interface MagneticButtonProps {
  children: ReactNode;
  radius?: number;
  className?: string;
}

/**
 * Subtle magnetic cursor follower constrained within a <=15px radius on pointer hover.
 */
export function MagneticButton({
  children,
  radius = 13,
  className = "",
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxOffset = Math.min(14, radius);
    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, dx * 0.28));
    const clampedY = Math.max(-maxOffset, Math.min(maxOffset, dy * 0.28));
    rawX.set(clampedX);
    rawY.set(clampedY);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}
