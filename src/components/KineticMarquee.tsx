import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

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
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 45,
    stiffness: 320,
  });

  // Positive scroll speed accelerates left; scrolling up reverses direction
  const velocityFactor = useTransform(smoothVelocity, [-1800, 0, 1800], [-3.5, 0, 3.5]);
  const skewX = useTransform(smoothVelocity, [-1800, 0, 1800], [5, 0, -5]);

  const directionRef = useRef(-1);

  useAnimationFrame((_, delta) => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.fx === "reduced"
    ) {
      return;
    }

    const vFactor = velocityFactor.get();
    if (vFactor < -0.15) {
      directionRef.current = 1; // scrolling up reverses marquee
    } else if (vFactor > 0.15) {
      directionRef.current = -1; // scrolling down drives forward
    }

    const baseSpeedPctPerSec = 2.6;
    const boost = Math.abs(vFactor) * 2.2;
    let next =
      baseX.get() + directionRef.current * (baseSpeedPctPerSec + boost) * (delta / 1000);

    // Wrap smoothly between -50% and 0%
    if (next <= -50) next += 50;
    else if (next > 0) next -= 50;

    baseX.set(next);
  });

  const xTransform = useTransform(baseX, (v) => `${v}%`);

  return (
    <section
      aria-label="Core capabilities ticker"
      className="border-y border-border bg-[var(--well)] py-4 overflow-hidden select-none"
    >
      <motion.div
        style={{ x: xTransform, skewX }}
        className="flex w-max will-change-transform"
      >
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
      </motion.div>
    </section>
  );
}
