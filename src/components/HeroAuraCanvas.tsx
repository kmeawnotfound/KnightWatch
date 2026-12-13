import { useEffect, useRef } from "react";

interface HeroAuraCanvasProps {
  isDark?: boolean;
}

/**
 * Full-bleed unclipped HTML5 canvas radial mesh aura that smoothly tracks
 * cursor coordinates with restrained obsidian, ice-cyan (#7DF9FF), and
 * electric-lime (#D2FF00) ambient caustics without horizontal seams.
 */
export function HeroAuraCanvas({ isDark = true }: HeroAuraCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let visible = true;

    const target = { x: 0.52, y: 0.34 };
    const current = { x: 0.52, y: 0.34 };
    let time = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const dx = Math.sin(time * 0.42) * 0.045;
      const dy = Math.cos(time * 0.32) * 0.035;

      const cx1 = (current.x + dx) * width;
      const cy1 = (current.y + dy) * height;
      const r1 = Math.max(width, height) * 0.58;

      // Primary subtle ice-cyan caustic field
      const grad1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, r1);
      if (isDark) {
        grad1.addColorStop(0, "rgba(125, 249, 255, 0.09)");
        grad1.addColorStop(0.4, "rgba(125, 249, 255, 0.03)");
        grad1.addColorStop(1, "rgba(5, 5, 7, 0)");
      } else {
        grad1.addColorStop(0, "rgba(14, 116, 144, 0.08)");
        grad1.addColorStop(0.45, "rgba(14, 116, 144, 0.02)");
        grad1.addColorStop(1, "rgba(245, 245, 247, 0)");
      }
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      // Counter-drift electric lime aura
      const cx2 = (1 - current.x * 0.5 - dx * 0.7) * width;
      const cy2 = (0.26 + current.y * 0.32 - dy) * height;
      const r2 = Math.max(width, height) * 0.46;

      const grad2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, r2);
      if (isDark) {
        grad2.addColorStop(0, "rgba(210, 255, 0, 0.06)");
        grad2.addColorStop(0.44, "rgba(210, 255, 0, 0.015)");
        grad2.addColorStop(1, "rgba(5, 5, 7, 0)");
      } else {
        grad2.addColorStop(0, "rgba(63, 98, 18, 0.06)");
        grad2.addColorStop(0.45, "rgba(63, 98, 18, 0.015)");
        grad2.addColorStop(1, "rgba(245, 245, 247, 0)");
      }
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);
    };

    const tick = () => {
      if (!visible) return;
      time += 0.014;
      current.x += (target.x - current.x) * 0.055;
      current.y += (target.y - current.y) * 0.055;
      drawFrame();
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!width || !height) return;
      const rect = canvas.getBoundingClientRect();
      target.x = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / width));
      target.y = Math.max(0.1, Math.min(0.9, (e.clientY - rect.top) / height));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible && !reducedMotion && !rafId) {
          rafId = window.requestAnimationFrame(tick);
        } else if (!visible && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 },
    );

    resize();
    drawFrame();
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 h-[115vh] w-full -z-10"
    />
  );
}
