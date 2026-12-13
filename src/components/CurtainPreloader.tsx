import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export function CurtainPreloader() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const duration = 820;
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Fast ease-out curve from 00 -> 100
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        window.setTimeout(() => setVisible(false), 120);
      }
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{
            clipPath: "inset(0% 0% 100% 0%)",
            transition: { duration: 0.45, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#050507] text-[#f4f4f5] px-6 py-8 sm:px-10 sm:py-10 pointer-events-none"
        >
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-display text-sm font-extrabold tracking-[-0.04em] text-zinc-100">
              KnightWatch
            </span>
            <span className="font-tech">Client-Side Chess Forensics</span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-heading text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-zinc-100">
                Initializing WASM Pool
              </span>
              <span className="font-mono text-4xl sm:text-6xl font-bold tabular-nums tracking-tight text-[#D2FF00]">
                {String(progress).padStart(2, "0")}
              </span>
            </div>
            <div className="h-px w-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#D2FF00] transition-[width] duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
