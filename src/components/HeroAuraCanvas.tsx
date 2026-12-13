import { useEffect, useRef } from "react";

interface HeroAuraCanvasProps {
  isDark?: boolean;
}

/**
 * Lightweight 60fps HTML5 canvas gradient mesh aura that smoothly tracks
 * cursor coordinates with restrained obsidian, ice-cyan (#7DF9FF), and
 * electric-lime (#D2FF00) ambient caustics.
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

    const target = { x: 0.52, y: 0.36 };
    const current = { x: 0.52, y: 0.36 };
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

      const dx = Math.sin(time * 0.45) * 0.05;
      const dy = Math.cos(time * 0.35) * 0.04;

      const cx1 = (current.x + dx) * width;
      const cy1 = (current.y + dy) * height;
      const r1 = Math.max(width, height) * 0.52;

      // Primary subtle ice-cyan caustic field
      const grad1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, r1);
      if (isDark) {
        grad1.addColorStop(0, "rgba(125, 249, 255, 0.11)");
        grad1.addColorStop(0.38, "rgba(125, 249, 255, 0.035)");
        grad1.addColorStop(1, "rgba(5, 5, 7, 0)");
      } else {
        grad1.addColorStop(0, "rgba(14, 116, 144, 0.09)");
        grad1.addColorStop(0.45, "rgba(14, 116, 144, 0.025)");
        grad1.addColorStop(1, "rgba(245, 245, 247, 0)");
      }
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      // Counter-drift electric lime aura
      const cx2 = (1 - current.x * 0.55 - dx * 0.8) * width;
      const cy2 = (0.28 + current.y * 0.35 - dy) * height;
      const r2 = Math.max(width, height) * 0.42;

      const grad2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, r2);
      if (isDark) {
        grad2.addColorStop(0, "rgba(210, 255, 0, 0.07)");
        grad2.addColorStop(0.42, "rgba(210, 255, 0, 0.02)");
        grad2.addColorStop(1, "rgba(5, 5, 7, 0)");
      } else {
        grad2.addColorStop(0, "rgba(63, 98, 18, 0.07)");
        grad2.addColorStop(0.45, "rgba(63, 98, 18, 0.02)");
        grad2.addColorStop(1, "rgba(245, 245, 247, 0)");
      }
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural horizon rule
      const horizonY = Math.round(height * 0.48) + 0.5;
      const ruleGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
      const lineAlpha = isDark ? "0.08" : "0.07";
      const lineRGB = isDark ? "255,255,255" : "9,9,11";
      ruleGrad.addColorStop(0, `rgba(${lineRGB}, 0)`);
      ruleGrad.addColorStop(0.25, `rgba(${lineRGB}, ${lineAlpha})`);
      ruleGrad.addColorStop(0.75, `rgba(${lineRGB}, ${lineAlpha})`);
      ruleGrad.addColorStop(1, `rgba(${lineRGB}, 0)`);
      ctx.strokeStyle = ruleGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();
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
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
