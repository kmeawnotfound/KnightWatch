import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const BOOT_KEY = "knightwatch:booted";
const CIPHER = "0123456789ABCDEF#/";

export function CurtainPreloader() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      return !window.sessionStorage.getItem(BOOT_KEY);
    } catch {
      return true;
    }
  });
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"boot" | "laser" | "exit">("boot");

  // Deterministic per-square reveal order across 64 cells
  const squareOrder = useMemo(
    () =>
      Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        return ((r * 7 + c * 11 + ((r ^ c) * 5)) % 64) / 64;
      }),
    [],
  );

  const dismiss = () => {
    try {
      window.sessionStorage.setItem(BOOT_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    const duration = 820;
    const start = performance.now();
    let raf = 0;
    let t1 = 0;
    let t2 = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2.4);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        setPhase("laser");
        t1 = window.setTimeout(() => setPhase("exit"), 130);
        t2 = window.setTimeout(dismiss, 520);
      }
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      if (t1) window.clearTimeout(t1);
      if (t2) window.clearTimeout(t2);
    };
  }, [visible]);

  const rawLabel = "CALIBRATING STOCKFISH 19 WASM // INITIALIZING THREAD POOL";
  const lockedLen = Math.floor((progress / 100) * rawLabel.length);
  const scrambledLabel = rawLabel
    .split("")
    .map((ch, idx) =>
      ch === " " || ch === "/" || idx <= lockedLen
        ? ch
        : CIPHER[(idx * 7 + progress) % CIPHER.length],
    )
    .join("");

  return (
    <AnimatePresence>
      {visible && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-auto select-none overflow-hidden"
        >
          {/* Top split curtain */}
          <motion.div
            initial={{ y: "0%" }}
            animate={{ y: phase === "exit" ? "-100%" : "0%" }}
            transition={{ duration: 0.42, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 top-0 h-1/2 bg-[#050507] border-b border-white/[0.06] flex flex-col justify-between px-6 py-7 sm:px-10"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-display text-base font-extrabold tracking-[-0.04em] text-zinc-100">
                KnightWatch
              </span>
              <button
                type="button"
                onClick={dismiss}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-400 hover:text-[#D2FF00] transition-colors cursor-pointer"
              >
                Skip boot
              </button>
            </div>

            <div className="mx-auto flex flex-col items-center gap-3 pb-4">
              {/* 8x8 miniature wireframe chess grid */}
              <div className="grid grid-cols-8 gap-0.5 rounded border border-white/10 bg-[#0B0B0F] p-1.5">
                {squareOrder.map((threshold, idx) => {
                  const active = progress / 100 >= threshold;
                  const isEdgeHot =
                    active && Math.abs(progress / 100 - threshold) < 0.08;
                  return (
                    <div
                      key={idx}
                      className={`h-2.5 w-2.5 sm:h-3 sm:w-3 transition-colors duration-100 ${
                        isEdgeHot
                          ? "bg-[#D2FF00]"
                          : active
                            ? (Math.floor(idx / 8) + (idx % 8)) % 2 === 0
                              ? "bg-white/20"
                              : "bg-[#7DF9FF]/25"
                            : "bg-white/[0.03]"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Bottom split curtain */}
          <motion.div
            initial={{ y: "0%" }}
            animate={{ y: phase === "exit" ? "100%" : "0%" }}
            transition={{ duration: 0.42, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#050507] flex flex-col justify-end px-6 py-8 sm:px-10"
          >
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-400 truncate">
                  {scrambledLabel}
                </span>
                <span className="font-mono text-3xl sm:text-5xl font-bold tabular-nums tracking-tight text-[#D2FF00]">
                  [{String(progress).padStart(2, "0")}%]
                </span>
              </div>
              <div className="h-[1px] w-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#D2FF00]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </motion.div>

          {/* Acid-lime horizontal laser slice */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={
              phase === "laser"
                ? { scaleX: 1, opacity: 1 }
                : phase === "exit"
                  ? { scaleX: 1, opacity: 0 }
                  : { scaleX: 0, opacity: 0 }
            }
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 origin-left bg-[#D2FF00] shadow-[0_0_18px_#D2FF00]"
          />
        </div>
      )}
    </AnimatePresence>
  );
}
