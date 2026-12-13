import { useEffect, useRef } from "react";

interface SiliconChessCanvasProps {
  isDark?: boolean;
  paused?: boolean;
}

/**
 * Full-viewport HTML5 canvas rendering a reactive perspective
 * chess-grid plane with subtle mouse lens warping and ambient hero aura.
 * Automatically pauses when `paused` is true (e.g. during live Stockfish WASM scans).
 */
export function SiliconChessCanvas({
  isDark = true,
  paused = false,
}: SiliconChessCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isPaused = paused || reducedMotion;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let cols = 14;
    let rows = 10;
    const cell = 78;

    const mouse = { x: -9999, y: -9999, smoothX: -9999, smoothY: -9999, active: false };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / cell) + 2;
      rows = Math.ceil(height / cell) + 2;
    };

    const projectNode = (c: number, r: number): [number, number] => {
      const baseX = (c - 0.5) * cell;
      const baseY = (r - 0.5) * cell;
      if (!mouse.active) return [baseX, baseY];
      const dx = baseX - mouse.smoothX;
      const dy = baseY - mouse.smoothY;
      const dist = Math.hypot(dx, dy);
      const radius = 210;
      if (dist > radius || dist < 1) return [baseX, baseY];
      const force = (1 - dist / radius) * 14;
      return [baseX + (dx / dist) * force, baseY + (dy / dist) * force];
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle ambient radial hero aura (no seams)
      const auraX = mouse.active ? mouse.smoothX : width * 0.52;
      const auraY = mouse.active ? mouse.smoothY : height * 0.3;
      const grad = ctx.createRadialGradient(
        auraX,
        auraY,
        0,
        auraX,
        auraY,
        Math.max(width, height) * 0.48
      );
      if (isDark) {
        grad.addColorStop(0, "rgba(125, 249, 255, 0.055)");
        grad.addColorStop(0.45, "rgba(210, 255, 0, 0.025)");
        grad.addColorStop(1, "rgba(5, 5, 7, 0)");
      } else {
        grad.addColorStop(0, "rgba(14, 116, 144, 0.05)");
        grad.addColorStop(0.5, "rgba(63, 98, 18, 0.02)");
        grad.addColorStop(1, "rgba(245, 245, 247, 0)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Grid lines (~2-3% opacity)
      ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.028)" : "rgba(9, 9, 11, 0.035)";
      ctx.lineWidth = 1;

      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const [px, py] = projectNode(c, r);
          if (c === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const [px, py] = projectNode(c, r);
          if (r === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Faint circuit nodes at intersections
      ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.075)" : "rgba(9, 9, 11, 0.08)";
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const [px, py] = projectNode(c, r);
          ctx.fillRect(px - 1, py - 1, 2, 2);
        }
      }
    };

    const tick = () => {
      if (mouse.active) {
        mouse.smoothX += (mouse.x - mouse.smoothX) * 0.14;
        mouse.smoothY += (mouse.y - mouse.smoothY) * 0.14;
      }
      draw();
      if (!isPaused) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      if (mouse.smoothX < -1000) {
        mouse.smoothX = e.clientX;
        mouse.smoothY = e.clientY;
      }
    };

    const onPointerLeave = () => {
      mouse.active = false;
    };

    resize();
    if (!isPaused) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      draw();
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
