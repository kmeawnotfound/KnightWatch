import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

interface SpotlightTiltCardProps {
  children: ReactNode;
  className?: string;
  tilt?: boolean;
  maxTiltDeg?: number;
  cursorLabel?: string;
  as?: "div" | "article" | "section";
  id?: string;
}

/**
 * Universal spotlight-bordered card with --mouse-x / --mouse-y CSS radial glow
 * and optional Framer Motion spring 3D tilt + subtle specular sweep.
 */
export function SpotlightTiltCard({
  children,
  className = "",
  tilt = true,
  maxTiltDeg = 3.2,
  cursorLabel,
  as = "div",
  id,
}: SpotlightTiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 260, damping: 26 });
  const rotateY = useSpring(rawRy, { stiffness: 260, damping: 26 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    node.style.setProperty("--mouse-x", `${x}px`);
    node.style.setProperty("--mouse-y", `${y}px`);
    node.style.setProperty("--spotlight-active", "1");

    if (
      tilt &&
      e.pointerType === "mouse" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      document.documentElement.dataset.fx !== "reduced"
    ) {
      const nx = (x / rect.width - 0.5) * 2; // -1..1
      const ny = (y / rect.height - 0.5) * 2; // -1..1
      rawRx.set(-ny * maxTiltDeg);
      rawRy.set(nx * maxTiltDeg);
    }
  };

  const handlePointerLeave = () => {
    const node = ref.current;
    if (node) {
      node.style.setProperty("--spotlight-active", "0");
    }
    rawRx.set(0);
    rawRy.set(0);
  };

  const MotionTag = motion[as];

  return (
    <MotionTag
      ref={ref}
      id={id}
      data-cursor={cursorLabel}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        tilt
          ? {
              rotateX,
              rotateY,
              transformPerspective: 1100,
              transformStyle: "preserve-3d",
            }
          : undefined
      }
      className={`spotlight-card ${className}`}
    >
      {children}
    </MotionTag>
  );
}
