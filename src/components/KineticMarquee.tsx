import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";

const MARQUEE_ITEMS = [
  { term: "Lichess NDJSON Stream", code: "PUBLIC API" },
  { term: "Stockfish 19 Lite WASM", code: "LOCAL WORKER POOL" },
  { term: "Chess.com Archives", code: "12-MONTH WINDOW" },
  { term: "Centipawn Deviation", code: "RATING CALIBRATED" },
  { term: "Position Tension Matrix", code: "WIN-PROB WEIGHTED" },
  { term: "Clock Cadence Uniformity", code: "<3S ANOMALY TRACE" },
  { term: "IndexedDB Vault", code: "OFFLINE PERSISTENCE" },
  { term: "Self-Contained HTML Dossiers", code: "EXPORTABLE" },
];

export function KineticMarquee() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const rawShift = useTransform(scrollYProgress, [0, 1], [60, -140]);
  const xShift = useSpring(rawShift, { stiffness: 120, damping: 24 });

  return (
    <section
      ref={sectionRef}
      aria-label="Core capabilities ticker"
      className="border-y border-border bg-[var(--well)] py-4 overflow-hidden select-none"
    >
      <motion.div style={{ x: xShift }} className="will-change-transform">
        <div className="flex w-max animate-marquee">
          {[0, 1].map((loopIdx) => (
            <div
              key={loopIdx}
              aria-hidden={loopIdx === 1}
              className="flex shrink-0 items-center gap-10 pr-10"
            >
              {MARQUEE_ITEMS.map((item) => (
                <div key={`${loopIdx}-${item.term}`} className="flex items-center gap-4 shrink-0">
                  <span className="font-heading text-base sm:text-lg font-semibold tracking-[-0.025em] text-foreground whitespace-nowrap">
                    {item.term}
                  </span>
                  <span className="font-tech text-muted-foreground whitespace-nowrap">
                    {item.code}
                  </span>
                  <span className="text-primary font-mono text-xs" aria-hidden="true">
                    /
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
