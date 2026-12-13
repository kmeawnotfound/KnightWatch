import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MagneticButton } from "./MagneticButton";
import { ScrambleText } from "./ScrambleText";
import { SplitHeading } from "./SplitHeading";
import { SpotlightTiltCard } from "./SpotlightTiltCard";

interface StickyNarrativeProps {
  onStartScan: () => void;
  onLoadDemo: (kind: "clean" | "suspect") => void;
}

const STEPS = [
  {
    index: "01",
    kicker: "Ingestion & Normalization",
    title: "Stream public archives directly into browser memory.",
    body: "Games arrive as raw Lichess NDJSON streams, Chess.com monthly endpoints, or multi-game PGN dumps. Clock annotations, move timestamps, and existing evaluations are normalized in milliseconds with zero backend storage.",
    tokens: [
      { key: "Source", val: "lichess.org/api/games/user/..." },
      { key: "Annotations", val: "[%eval +0.34] · [%clk 0:09:42]" },
      { key: "Rating Split", val: "Blitz 2410 · Rapid 2485" },
      { key: "Clock Extraction", val: "Delta think_time per ply" },
    ],
  },
  {
    index: "02",
    kicker: "WebAssembly Engine Pool",
    title: "Evaluate contested positions across parallel CPU cores.",
    body: "When games lack deep annotations, KnightWatch boots a local Stockfish 19 Lite WebAssembly worker pool using all available threads minus one—comparing human choices against engine principal variations.",
    tokens: [
      { key: "Engine Binary", val: "stockfish-19-lite-single-v2.wasm" },
      { key: "Played Move", val: "27.Qg4 · 0.9s think time" },
      { key: "Engine Best", val: "27.Qg4 · 0 cp loss (exact match)" },
      { key: "Position Tension", val: "0.78 (high tactical complexity)" },
    ],
  },
  {
    index: "03",
    kicker: "Seven-Factor Calibration",
    title: "Separate natural brilliance from engine uniformity.",
    body: "Single-game spikes happen to every strong player. KnightWatch aggregates centipawn loss, fast-move accuracy, top-line agreement, rating performance, and timing uniformity into a peer-calibrated z-score composite.",
    tokens: [
      { key: "ACPL Z-Score", val: "+3.18σ (weight 0.30)" },
      { key: "Fast Accuracy", val: "+2.94σ (weight 0.25)" },
      { key: "Time Uniformity", val: "+2.15σ (weight 0.15)" },
      { key: "Composite Screen", val: "89 / 100 · High statistical signal" },
    ],
  },
];

export function StickyNarrative({ onStartScan, onLoadDemo }: StickyNarrativeProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 70%", "end 60%"],
  });
  const spineScaleY = useTransform(scrollYProgress, [0, 1], [0.05, 1]);
  const nodeTopPct = useTransform(scrollYProgress, [0, 1], ["4%", "96%"]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stepRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setActiveStep(idx);
          }
        },
        { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 },
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const current = STEPS[activeStep] ?? STEPS[0];

  return (
    <section
      ref={sectionRef}
      id="sticky-narrative"
      className="scroll-mt-28 mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6 sm:py-24 border-t border-[var(--border-soft)]"
    >
      <div className="mb-12">
        <span className="font-tech text-primary block mb-2">
          <ScrambleText text="Forensic Methodology" scrambleOnHover />
        </span>
        <SplitHeading
          text="Three deterministic stages from PGN to dossier."
          className="text-3xl sm:text-4xl max-w-[20ch]"
        />
      </div>

      <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        {/* Left Scrolling Steps */}
        <div className="lg:col-span-5 space-y-6 lg:space-y-12">
          {STEPS.map((step, idx) => {
            const isActive = activeStep === idx;
            return (
              <div
                key={step.index}
                ref={(el) => {
                  stepRefs.current[idx] = el;
                }}
                onClick={() => setActiveStep(idx)}
              >
                <SpotlightTiltCard
                  tilt={false}
                  cursorLabel={`STAGE ${step.index}`}
                  className={`rounded-2xl border p-6 transition-all duration-200 cursor-pointer lg:min-h-[240px] flex flex-col justify-center ${
                    isActive
                      ? "border-primary/60 bg-card"
                      : "border-border bg-card/45 opacity-75 hover:opacity-100"
                  }`}
                >
                  <div className="relative z-10 flex items-center gap-3 mb-3">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isActive ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      <ScrambleText text={step.index} scrambleOnHover />
                    </span>
                    <span className="font-tech text-muted-foreground">{step.kicker}</span>
                  </div>
                  <h3 className="relative z-10 font-heading text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-foreground mb-3">
                    {step.title}
                  </h3>
                  <p className="relative z-10 text-[15px] leading-[1.6] text-muted-foreground max-w-[46ch]">
                    {step.body}
                  </p>
                </SpotlightTiltCard>
              </div>
            );
          })}
        </div>

        {/* Center Gutter Acid-Lime Laser Spine (Desktop) */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute left-[41.666%] top-4 bottom-4 w-px -translate-x-1/2"
        >
          <div className="h-full w-full bg-white/[0.06]" />
          <motion.div
            style={{ scaleY: spineScaleY }}
            className="absolute inset-x-0 top-0 h-full origin-top bg-gradient-to-b from-primary via-primary to-[var(--signal-teal)] shadow-[0_0_12px_rgba(210,255,0,0.45)]"
          />
          <motion.div
            style={{ top: nodeTopPct }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_14px_#D2FF00]"
          />
        </div>

        {/* Right Sticky Morphing Stage */}
        <div className="lg:col-span-7 lg:sticky lg:top-28">
          <SpotlightTiltCard
            tilt
            maxTiltDeg={2}
            cursorLabel="INSPECT"
            className="rounded-2xl border border-border bg-card p-6 sm:p-8 min-h-[400px] flex flex-col justify-between"
          >
            <div className="relative z-10 flex items-center justify-between gap-4 border-b border-[var(--border-soft)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-primary">
                  STAGE <ScrambleText key={current.index} text={current.index} />
                </span>
                <span className="font-tech text-muted-foreground">{current.kicker}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {STEPS.map((s, i) => (
                  <button
                    key={s.index}
                    type="button"
                    aria-label={`Jump to stage ${s.index}`}
                    onClick={() => setActiveStep(i)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === activeStep
                        ? "w-7 bg-primary"
                        : "w-2 bg-border hover:bg-muted-foreground"
                    }`}
                  />
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 py-6 space-y-6"
              >
                {activeStep === 0 && (
                  <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--well)] p-5 font-mono text-xs space-y-2.5">
                    <div className="text-muted-foreground">
                      [Event &quot;Rated Blitz game&quot;] · [WhiteElo &quot;2412&quot;] · [BlackElo &quot;2398&quot;]
                    </div>
                    <div className="text-foreground leading-relaxed">
                      1. e4 &#123; [%clk 0:03:00] &#125; c5 &#123; [%clk 0:03:00] &#125; 2. Nf3 &#123;{" "}
                      <span className="text-[var(--signal-teal)]">[%eval 0.22]</span> [%clk 0:02:59] &#125;
                    </div>
                    <div className="pt-2 border-t border-[var(--border-soft)] flex items-center justify-between text-[11px] text-primary">
                      <span>PARSED 42 PLIES · CLOCK COVERAGE 100%</span>
                      <span>LOCAL BUFFER</span>
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--well)] p-5 space-y-4">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="text-[var(--signal-teal)]">pv: 27.Qg4 Re8 28.h4 Bf8</span>
                      <span className="text-primary font-semibold">+2.45 · depth 14</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[1, 2, 3, 4].map((core) => (
                        <div
                          key={core}
                          className="rounded-lg border border-border bg-card p-2.5 font-mono text-[11px]"
                        >
                          <div className="text-muted-foreground">WASM #{core}</div>
                          <div className="mt-1 font-semibold text-foreground tabular-nums">
                            {390 + core * 14} kn/s
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--well)] p-5 space-y-3">
                    {[
                      { label: "ACPL deviation", val: "+3.18σ", w: 88, hot: true },
                      { label: "Fast-move accuracy", val: "+2.94σ", w: 82, hot: true },
                      { label: "Top-line agreement", val: "+3.45σ", w: 94, hot: true },
                      { label: "Peer rating delta", val: "+2.71σ", w: 74, hot: false },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between font-mono text-[11px] tabular-nums">
                          <span className="text-muted-foreground">{row.label}</span>
                          <span
                            className={`normal-case ${
                              row.hot ? "text-primary font-semibold" : "text-[var(--signal-teal)]"
                            }`}
                          >
                            {row.val}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-card overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${row.w}%`,
                              backgroundColor: row.hot ? "var(--primary)" : "var(--signal-teal)",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {current.tokens.map((t) => (
                    <div
                      key={t.key}
                      className="rounded-lg border border-[var(--border-soft)] bg-[var(--well)] px-3.5 py-2.5"
                    >
                      <dt className="font-tech text-muted-foreground">{t.key}</dt>
                      <dd className="normal-case mt-1 font-mono text-xs font-medium text-foreground truncate">
                        {t.val}
                      </dd>
                    </div>
                  ))}
                </dl>
              </motion.div>
            </AnimatePresence>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
              <MagneticButton radius={20} cursorLabel="SCAN">
                <Button size="sm" onClick={onStartScan}>
                  Scan a player now
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </MagneticButton>
              <Button variant="ghost" size="sm" onClick={() => onLoadDemo("clean")}>
                Compare clean GM baseline
              </Button>
            </div>
          </SpotlightTiltCard>
        </div>
      </div>
    </section>
  );
}
