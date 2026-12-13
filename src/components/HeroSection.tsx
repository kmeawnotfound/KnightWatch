import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { HeroAuraCanvas } from "./HeroAuraCanvas";
import { MagneticButton } from "./MagneticButton";

interface HeroSectionProps {
  isDark: boolean;
  onStartScan: () => void;
  onLoadDemo: (kind: "clean" | "suspect") => void;
}

const HEADLINE_WORDS = ["Expose", "silicon", "precision", "in", "human", "play."];

interface PreviewSample {
  id: "clean" | "suspect";
  label: string;
  player: string;
  score: number;
  rawZ: string;
  acpl: string;
  accuracy: string;
  fastAcc: string;
  bars: Array<{ label: string; z: number; pct: number }>;
  fenGrid: string[][];
}

const SAMPLES: Record<"clean" | "suspect", PreviewSample> = {
  clean: {
    id: "clean",
    label: "GM Broadcast Control",
    player: "Classical Sample · 8 Games",
    score: 22,
    rawZ: "+0.26σ",
    acpl: "16.7",
    accuracy: "93.6%",
    fastAcc: "98.6%",
    bars: [
      { label: "ACPL deviation", z: 0.65, pct: 34 },
      { label: "Fast accuracy", z: 0.52, pct: 28 },
      { label: "Top match", z: 0.0, pct: 18 },
      { label: "Performance", z: -0.24, pct: 12 },
      { label: "Time uniformity", z: -2.0, pct: 8 },
    ],
    fenGrid: [
      ["r", "", "", "q", "", "r", "k", ""],
      ["p", "p", "", "", "b", "p", "p", "p"],
      ["", "", "n", "p", "", "n", "", ""],
      ["", "", "", "", "p", "", "", ""],
      ["", "", "B", "P", "P", "", "", ""],
      ["", "", "N", "", "", "N", "", ""],
      ["P", "P", "P", "", "", "P", "P", "P"],
      ["R", "", "B", "Q", "", "R", "K", ""],
    ],
  },
  suspect: {
    id: "suspect",
    label: "Synthetic Engine Profile",
    player: "Calibration Fixture · 6 Games",
    score: 89,
    rawZ: "+3.42σ",
    acpl: "5.2",
    accuracy: "98.9%",
    fastAcc: "99.4%",
    bars: [
      { label: "ACPL deviation", z: 3.18, pct: 92 },
      { label: "Fast accuracy", z: 2.94, pct: 88 },
      { label: "Top match", z: 3.45, pct: 96 },
      { label: "Performance", z: 2.71, pct: 82 },
      { label: "Time uniformity", z: 2.15, pct: 74 },
    ],
    fenGrid: [
      ["", "", "r", "", "", "r", "k", ""],
      ["p", "b", "", "", "", "p", "p", "p"],
      ["", "p", "n", "", "p", "", "", ""],
      ["", "", "", "q", "P", "", "", ""],
      ["", "", "", "N", "", "", "", ""],
      ["", "", "N", "", "B", "", "", ""],
      ["P", "P", "", "Q", "", "P", "P", "P"],
      ["", "", "R", "", "", "R", "K", ""],
    ],
  },
};

const PIECE_GLYPHS: Record<string, string> = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

export function HeroSection({ isDark, onStartScan, onLoadDemo }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const frameContainerRef = useRef<HTMLDivElement>(null);
  const [sampleKind, setSampleKind] = useState<"clean" | "suspect">("suspect");
  const sample = SAMPLES[sampleKind];

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const copyY = useTransform(heroScroll, [0, 1], [0, -48]);
  const copyOpacity = useTransform(heroScroll, [0, 0.72], [1, 0.15]);

  const { scrollYProgress } = useScroll({
    target: frameContainerRef,
    offset: ["start end", "center center"],
  });

  const frameScale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  const frameRotateX = useTransform(scrollYProgress, [0, 1], [8, 0]);
  const frameY = useTransform(scrollYProgress, [0, 1], [24, 0]);

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] flex flex-col justify-center overflow-hidden pt-24 pb-16 sm:pt-32 sm:pb-20"
    >
      <HeroAuraCanvas isDark={isDark} />

      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-6">
        <motion.div
          style={{ y: copyY, opacity: copyOpacity }}
          className="mx-auto max-w-4xl text-center will-change-transform"
        >
          <p className="font-tech text-muted-foreground mb-5">
            Stockfish 19 Lite WASM · Client-Side Chess Forensics
          </p>

          <h1 className="font-display text-[clamp(2.15rem,6vw,5.4rem)] font-extrabold tracking-[-0.035em] leading-[0.98] text-balance text-foreground">
            {HEADLINE_WORDS.map((word, index) => (
              <span key={`${word}-${index}`} className="inline-block overflow-hidden align-bottom mr-[0.22em] pb-[0.06em]">
                <motion.span
                  className={`inline-block ${word === "silicon" ? "text-primary" : ""}`}
                  initial={{ y: "112%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{
                    duration: 0.65,
                    delay: 0.05 + index * 0.055,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-[60ch] text-[17px] leading-[1.6] text-muted-foreground"
          >
            Stream public Lichess or Chess.com histories, evaluate moves locally with WebAssembly
            Stockfish, and isolate centipawn anomalies against rating-calibrated baselines.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <MagneticButton>
              <Button size="lg" onClick={onStartScan} className="rounded-full px-6">
                Launch scanner
                <ArrowDownRight className="h-4 w-4" />
              </Button>
            </MagneticButton>
            <Button
              variant="outline"
              size="lg"
              onClick={() => onLoadDemo("suspect")}
              className="rounded-full px-6"
            >
              Inspect live demo
              <ArrowUpRight className="h-4 w-4 text-[var(--signal-teal)]" />
            </Button>
          </motion.div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 font-tech text-muted-foreground">
            <span>Zero server storage</span>
            <span aria-hidden="true">·</span>
            <span>Local WASM thread pool</span>
            <span aria-hidden="true">·</span>
            <span>Statistical screening only</span>
          </div>
        </motion.div>

        {/* Scroll-reactive Monochrome Product Frame */}
        <div
          ref={frameContainerRef}
          className="mt-14 sm:mt-16 [perspective:1400px]"
        >
          <motion.div
            style={{ scale: frameScale, rotateX: frameRotateX, y: frameY }}
            className="mx-auto max-w-5xl rounded-2xl border border-border bg-card p-3 sm:p-5 shadow-[0_32px_90px_rgba(0,0,0,0.55)] will-change-transform"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-3.5 mb-4">
              <div className="flex items-center gap-3">
                <span className="font-tech text-foreground">Forensic Telemetry Preview</span>
                <span className="font-tech text-muted-foreground hidden sm:inline">
                  · {sample.player}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-border bg-[var(--well)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setSampleKind("clean")}
                    className={`rounded-md px-2.5 py-1 font-tech transition-colors cursor-pointer ${
                      sampleKind === "clean"
                        ? "bg-card text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Clean GM · 22
                  </button>
                  <button
                    type="button"
                    onClick={() => setSampleKind("suspect")}
                    className={`rounded-md px-2.5 py-1 font-tech transition-colors cursor-pointer ${
                      sampleKind === "suspect"
                        ? "bg-card text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Suspect · 89
                  </button>
                </div>

                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onLoadDemo(sample.id)}
                  className="font-tech text-[var(--signal-teal)] hover:text-[var(--signal-teal)]"
                >
                  Open full dossier
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-center">
              {/* Crisp Monochrome 8x8 Board Snapshot */}
              <div className="lg:col-span-5">
                <div className="mx-auto max-w-[280px] overflow-hidden rounded-lg border border-border bg-[var(--well)] p-2">
                  <div className="grid grid-cols-8 aspect-square overflow-hidden rounded-sm border border-[var(--border-soft)]">
                    {sample.fenGrid.map((row, r) =>
                      row.map((piece, c) => {
                        const isLight = (r + c) % 2 === 0;
                        const highlight =
                          (sampleKind === "suspect" && ((r === 3 && c === 4) || (r === 4 && c === 3))) ||
                          (sampleKind === "clean" && ((r === 4 && c === 2) || (r === 2 && c === 5)));
                        return (
                          <div
                            key={`${r}-${c}`}
                            className={`flex items-center justify-center text-base sm:text-lg leading-none select-none ${
                              isLight
                                ? "bg-zinc-200 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100"
                                : "bg-zinc-400/70 dark:bg-[#050507] text-zinc-950 dark:text-zinc-200"
                            } ${
                              highlight
                                ? "ring-1 ring-inset ring-[var(--signal-teal)]/80"
                                : ""
                            }`}
                          >
                            {piece ? PIECE_GLYPHS[piece] : ""}
                          </div>
                        );
                      }),
                    )}
                  </div>
                </div>
              </div>

              {/* Telemetry Readout & Z-Score Bars */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-[var(--border-soft)] pb-4">
                  <div>
                    <span className="font-tech text-muted-foreground block">Composite</span>
                    <span
                      className={`font-mono text-2xl font-bold tabular-nums ${
                        sampleKind === "suspect" ? "text-primary" : "text-[var(--signal-teal)]"
                      }`}
                    >
                      {sample.score}
                      <span className="text-xs font-normal text-muted-foreground">/100</span>
                    </span>
                  </div>
                  <div>
                    <span className="font-tech text-muted-foreground block">Raw Z</span>
                    <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                      {sample.rawZ}
                    </span>
                  </div>
                  <div>
                    <span className="font-tech text-muted-foreground block">ACPL</span>
                    <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                      {sample.acpl}
                    </span>
                  </div>
                  <div>
                    <span className="font-tech text-muted-foreground block">Accuracy</span>
                    <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                      {sample.accuracy}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {sample.bars.map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex items-center justify-between font-tech text-muted-foreground">
                        <span>{bar.label}</span>
                        <span className="tabular-nums text-foreground">
                          {bar.z >= 0 ? `+${bar.z.toFixed(2)}σ` : `${bar.z.toFixed(2)}σ`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--well)]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${bar.pct}%`,
                            backgroundColor:
                              bar.z >= 2
                                ? "var(--primary)"
                                : "var(--signal-teal)",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
