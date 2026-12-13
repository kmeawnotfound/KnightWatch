import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CornerMarks } from "./CornerMarks";
import { MagneticButton } from "./MagneticButton";
import { ScrambleText } from "./ScrambleText";
import { SpotlightTiltCard } from "./SpotlightTiltCard";

interface HeroSectionProps {
  onStartScan: () => void;
  onLoadDemo: (kind: "clean" | "suspect") => void;
}

const HEADLINE_LINES = [
  ["Expose", "silicon"],
  ["precision", "in"],
  ["human", "play."],
];

interface PreviewSample {
  id: "clean" | "suspect";
  label: string;
  player: string;
  score: number;
  rawZ: string;
  acpl: string;
  accuracy: string;
  moveNotation: string;
  moveChip: string;
  arrow: { from: [number, number]; to: [number, number] };
  candidateArrows: Array<{ from: [number, number]; to: [number, number] }>;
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
    moveNotation: "14.Bc4",
    moveChip: "18.2s · Human Variance",
    arrow: { from: [5, 7], to: [2, 4] },
    candidateArrows: [
      { from: [2, 5], to: [4, 4] },
      { from: [3, 6], to: [3, 4] },
    ],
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
    moveNotation: "27.Qg4",
    moveChip: "0.4s · Top Engine Line",
    arrow: { from: [3, 6], to: [6, 4] },
    candidateArrows: [
      { from: [3, 4], to: [5, 2] },
      { from: [2, 7], to: [2, 3] },
    ],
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
      ["", "", "", "N", "", "", "Q", ""],
      ["", "", "N", "", "B", "", "", ""],
      ["P", "P", "", "", "", "P", "P", "P"],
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

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

/**
 * Rapid mechanical two-digit rolling odometer for composite signal 22 <-> 89.
 */
function RollingOdometer({ value }: { value: number }) {
  const digits = String(Math.max(0, Math.min(99, value)))
    .padStart(2, "0")
    .split("")
    .map(Number);

  return (
    <span className="inline-flex h-[1.1em] overflow-hidden align-bottom leading-[1.1]">
      {digits.map((digit, slotIdx) => (
        <span key={slotIdx} className="relative inline-block h-[1.1em] w-[0.62em] overflow-hidden">
          <motion.span
            initial={false}
            animate={{ y: `-${digit * 10}%` }}
            transition={{
              type: "spring",
              stiffness: 240,
              damping: 22,
              mass: 0.7,
              delay: slotIdx * 0.04,
            }}
            className="flex flex-col will-change-transform"
          >
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <span key={n} className="block h-[1.1em] text-center">
                {n}
              </span>
            ))}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function arrowGeometry(from: [number, number], to: [number, number]) {
  const x1 = from[0] + 0.5;
  const y1 = from[1] + 0.5;
  const x2 = to[0] + 0.5;
  const y2 = to[1] + 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tipX = x2 - ux * 0.14;
  const tipY = y2 - uy * 0.14;
  const shaftEndX = tipX - ux * 0.24;
  const shaftEndY = tipY - uy * 0.24;
  return { x1, y1, tipX, tipY, shaftEndX, shaftEndY, ux, uy };
}

export function HeroSection({ onStartScan, onLoadDemo }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const frameContainerRef = useRef<HTMLDivElement>(null);
  const [sampleKind, setSampleKind] = useState<"clean" | "suspect">("suspect");
  const [shockwaveKey, setShockwaveKey] = useState(0);
  const [scanCycle, setScanCycle] = useState(0);
  const sample = SAMPLES[sampleKind];

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const copyY = useTransform(heroScroll, [0, 1], [0, -44]);
  const copyOpacity = useTransform(heroScroll, [0, 0.78], [1, 0.18]);

  const { scrollYProgress } = useScroll({
    target: frameContainerRef,
    offset: ["start end", "center center"],
  });
  const frameScale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const frameRotateX = useTransform(scrollYProgress, [0, 1], [6, 0]);
  const frameY = useTransform(scrollYProgress, [0, 1], [22, 0]);

  // Periodic laser sweep across preview chessboard
  useEffect(() => {
    const id = window.setInterval(() => {
      setScanCycle((c) => c + 1);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const switchSample = (next: "clean" | "suspect") => {
    if (next === sampleKind) return;
    setSampleKind(next);
    setShockwaveKey((k) => k + 1);
    setScanCycle((c) => c + 1);
  };

  const mainArrow = arrowGeometry(sample.arrow.from, sample.arrow.to);
  const arrowColor = sampleKind === "suspect" ? "#D2FF00" : "#7DF9FF";

  let wordOrder = 0;

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] flex flex-col justify-center overflow-x-clip pt-28 pb-16 sm:pt-32 sm:pb-20"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-6">
        <motion.div
          style={{ y: copyY, opacity: copyOpacity }}
          className="mx-auto max-w-4xl text-center will-change-transform"
        >
          <p className="font-tech text-muted-foreground mb-5">
            <ScrambleText text="Stockfish 19 Lite WASM · Client-Side Chess Forensics" />
          </p>

          <h1 className="font-display text-[clamp(2.25rem,5.7vw,5.15rem)] font-extrabold tracking-[-0.04em] leading-[0.98] text-foreground">
            {HEADLINE_LINES.map((line, lineIdx) => (
              <span key={lineIdx} className="block">
                {line.map((word) => {
                  const idx = wordOrder++;
                  const isSilicon = word === "silicon";
                  return (
                    <span
                      key={`${word}-${idx}`}
                      className="inline-block overflow-hidden align-bottom mr-[0.22em] last:mr-0 pb-[0.06em]"
                    >
                      <motion.span
                        className={`inline-block ${
                          isSilicon ? "text-primary glitch-silicon cursor-crosshair" : ""
                        }`}
                        initial={{ y: "112%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        transition={{
                          duration: 0.65,
                          delay: 0.05 + idx * 0.055,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        {word}
                      </motion.span>
                    </span>
                  );
                })}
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
            <MagneticButton radius={24} cursorLabel="SCAN">
              <Button size="lg" onClick={onStartScan} className="rounded-full px-6">
                Launch scanner
                <ArrowDownRight className="h-4 w-4" />
              </Button>
            </MagneticButton>
            <MagneticButton radius={24} cursorLabel="DEMO">
              <Button
                variant="outline"
                size="lg"
                onClick={() => onLoadDemo("suspect")}
                className="rounded-full px-6"
              >
                Inspect live demo
                <ArrowUpRight className="h-4 w-4 text-[var(--signal-teal)]" />
              </Button>
            </MagneticButton>
          </motion.div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 font-tech text-muted-foreground">
            <span>Zero server storage</span>
            <span aria-hidden="true">·</span>
            <span>Local WASM thread pool</span>
            <span aria-hidden="true">·</span>
            <span>Statistical screening only</span>
          </div>
        </motion.div>

        {/* 3D Scroll-Flattening Monochrome Product Frame + Spotlight + Shockwave */}
        <div ref={frameContainerRef} className="mt-14 sm:mt-16 [perspective:1200px]">
          <motion.div
            style={{ scale: frameScale, rotateX: frameRotateX, y: frameY }}
            className="mx-auto max-w-5xl will-change-transform"
          >
            <SpotlightTiltCard
              tilt
              maxTiltDeg={2.4}
              cursorLabel="INSPECT"
              className="relative rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-[0_32px_90px_rgba(0,0,0,0.55)]"
            >
              <CornerMarks />

              {/* Shockwave border pulse on toggle */}
              <AnimatePresence>
                {shockwaveKey > 0 && (
                  <motion.span
                    key={shockwaveKey}
                    aria-hidden="true"
                    initial={{ opacity: 0.85, scale: 0.99 }}
                    animate={{ opacity: 0, scale: 1.03 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className={`pointer-events-none absolute inset-0 rounded-2xl border-2 z-30 ${
                      sampleKind === "suspect"
                        ? "border-primary shadow-[0_0_24px_rgba(210,255,0,0.35)]"
                        : "border-[var(--signal-teal)] shadow-[0_0_24px_rgba(125,249,255,0.35)]"
                    }`}
                  />
                )}
              </AnimatePresence>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-3.5 mb-5">
                <div className="flex items-center gap-3">
                  <span className="font-tech text-foreground">Forensic Telemetry Preview</span>
                  <span className="font-tech text-muted-foreground hidden sm:inline">
                    · {sample.player}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-border bg-[var(--well)] p-0.5">
                    <button
                      type="button"
                      data-cursor="PROBE"
                      onClick={() => switchSample("clean")}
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
                      data-cursor="PROBE"
                      onClick={() => switchSample("suspect")}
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
                    data-cursor="INSPECT"
                    onClick={() => onLoadDemo(sample.id)}
                    className="font-tech text-[var(--signal-teal)] hover:text-[var(--signal-teal)]"
                  >
                    Open full dossier
                  </Button>
                </div>
              </div>

              <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
                {/* 8x8 Chessboard + Diagonal Stockfish Laser Scan + Candidate PV Arrows */}
                <div className="lg:col-span-5">
                  <div className="mx-auto max-w-[296px] space-y-2.5">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                      <span className="font-semibold text-foreground">{sample.moveNotation}</span>
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={sample.moveChip}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2 }}
                          className={`rounded border px-2 py-0.5 text-[10.5px] font-medium ${
                            sampleKind === "suspect"
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-[var(--signal-teal)]/35 bg-[var(--signal-teal)]/10 text-[var(--signal-teal)]"
                          }`}
                        >
                          {sample.moveChip}
                        </motion.span>
                      </AnimatePresence>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-border bg-[var(--well)] p-2">
                      <div className="relative grid grid-cols-8 aspect-square overflow-hidden rounded-sm border border-[var(--border-soft)]">
                        {sample.fenGrid.map((row, r) =>
                          row.map((piece, c) => {
                            const isLight = (r + c) % 2 === 0;
                            const isFrom =
                              sample.arrow.from[0] === c && sample.arrow.from[1] === r;
                            const isTo = sample.arrow.to[0] === c && sample.arrow.to[1] === r;
                            return (
                              <div
                                key={`${r}-${c}`}
                                className={`relative flex items-center justify-center text-base sm:text-lg leading-none select-none transition-colors duration-300 ${
                                  isLight
                                    ? "bg-zinc-200 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100"
                                    : "bg-zinc-400/70 dark:bg-[#050507] text-zinc-950 dark:text-zinc-200"
                                }`}
                                style={{
                                  boxShadow: isTo
                                    ? `inset 0 0 0 2px ${arrowColor}`
                                    : isFrom
                                      ? `inset 0 0 0 1.5px rgba(255,255,255,0.28)`
                                      : undefined,
                                }}
                              >
                                {c === 0 && (
                                  <span className="pointer-events-none absolute left-0.5 top-0.5 font-mono text-[8.5px] leading-none tabular-nums opacity-55">
                                    {8 - r}
                                  </span>
                                )}
                                {r === 7 && (
                                  <span className="pointer-events-none absolute right-0.5 bottom-0.5 font-mono text-[8.5px] leading-none tabular-nums opacity-55">
                                    {FILES[c]}
                                  </span>
                                )}
                                {piece ? PIECE_GLYPHS[piece] : ""}
                              </div>
                            );
                          }),
                        )}

                        {/* Diagonal Stockfish Laser Scan Beam (a1 -> h8) */}
                        <motion.div
                          key={`laser-${scanCycle}`}
                          aria-hidden="true"
                          initial={{ x: "-140%", y: "140%", opacity: 0.7 }}
                          animate={{ x: "140%", y: "-140%", opacity: 0 }}
                          transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute inset-[-35%] rotate-45"
                        >
                          <div className="h-full w-10 mx-auto bg-gradient-to-r from-transparent via-primary/45 to-transparent blur-[1px]" />
                        </motion.div>

                        {/* Branching Candidate PV Arrows + Locked Primary Move Arrow */}
                        <svg
                          viewBox="0 0 8 8"
                          className="pointer-events-none absolute inset-0 h-full w-full"
                          aria-hidden="true"
                        >
                          {sample.candidateArrows.map((cand, idx) => {
                            const g = arrowGeometry(cand.from, cand.to);
                            return (
                              <motion.g
                                key={`cand-${scanCycle}-${idx}`}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: [0, 0.55, 0] }}
                                transition={{
                                  duration: 0.9,
                                  delay: idx * 0.14,
                                  ease: "easeInOut",
                                }}
                              >
                                <line
                                  x1={g.x1}
                                  y1={g.y1}
                                  x2={g.shaftEndX}
                                  y2={g.shaftEndY}
                                  stroke="#7DF9FF"
                                  strokeWidth="0.11"
                                  strokeDasharray="0.2 0.18"
                                  strokeLinecap="round"
                                />
                                <polygon
                                  points={`${g.tipX},${g.tipY} ${g.shaftEndX - g.uy * 0.12},${
                                    g.shaftEndY + g.ux * 0.12
                                  } ${g.shaftEndX + g.uy * 0.12},${g.shaftEndY - g.ux * 0.12}`}
                                  fill="#7DF9FF"
                                />
                              </motion.g>
                            );
                          })}

                          <motion.line
                            key={`${sampleKind}-line-${scanCycle}`}
                            x1={mainArrow.x1}
                            y1={mainArrow.y1}
                            x2={mainArrow.shaftEndX}
                            y2={mainArrow.shaftEndY}
                            stroke={arrowColor}
                            strokeWidth="0.16"
                            strokeLinecap="round"
                            initial={{ pathLength: 0, opacity: 0.2 }}
                            animate={{ pathLength: 1, opacity: 0.9 }}
                            transition={{ duration: 0.42, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                          />
                          <motion.polygon
                            key={`${sampleKind}-head-${scanCycle}`}
                            points={`${mainArrow.tipX},${mainArrow.tipY} ${
                              mainArrow.shaftEndX - mainArrow.uy * 0.17
                            },${mainArrow.shaftEndY + mainArrow.ux * 0.17} ${
                              mainArrow.shaftEndX + mainArrow.uy * 0.17
                            },${mainArrow.shaftEndY - mainArrow.ux * 0.17}`}
                            fill={arrowColor}
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 0.94, scale: 1 }}
                            transition={{ duration: 0.25, delay: 0.28 }}
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Telemetry Readout + Odometer + Spring-Staggered Z-Score Bars */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-[var(--border-soft)] pb-4">
                    <div>
                      <span className="font-tech text-muted-foreground block">Composite</span>
                      <span
                        className={`font-mono text-2xl font-bold tabular-nums transition-colors duration-300 ${
                          sampleKind === "suspect" ? "text-primary" : "text-[var(--signal-teal)]"
                        }`}
                      >
                        <RollingOdometer value={sample.score} />
                        <span className="text-xs font-normal text-muted-foreground">/100</span>
                      </span>
                    </div>
                    <div>
                      <span className="font-tech text-muted-foreground block">Raw Z</span>
                      <span className="normal-case font-mono text-2xl font-bold tabular-nums text-foreground">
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
                    {sample.bars.map((bar, idx) => (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-tech text-muted-foreground">{bar.label}</span>
                          <span className="normal-case font-mono text-[11px] font-medium tabular-nums text-foreground">
                            {bar.z >= 0 ? `+${bar.z.toFixed(2)}σ` : `${bar.z.toFixed(2)}σ`}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--well)]">
                          <motion.div
                            className="h-full rounded-full"
                            initial={false}
                            animate={{
                              width: `${bar.pct}%`,
                              backgroundColor:
                                bar.z >= 2 ? "var(--primary)" : "var(--signal-teal)",
                            }}
                            transition={{
                              type: "spring",
                              stiffness: 180,
                              damping: 18,
                              delay: idx * 0.045,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </SpotlightTiltCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
