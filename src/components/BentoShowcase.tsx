import { useId, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";

import heroObservatoryImg from "@/assets/images/hero_chess_observatory_1797141668682.jpg";
import { Button } from "@/components/ui/button";
import type { ScanTab } from "./Header";
import { MagneticButton } from "./MagneticButton";
import { ScrambleText } from "./ScrambleText";
import { SplitHeading } from "./SplitHeading";
import { SpotlightTiltCard } from "./SpotlightTiltCard";

interface BentoShowcaseProps {
  selectedDepth: string;
  onSelectDepth: (depth: string) => void;
  onSelectTab: (tab: ScanTab) => void;
  onLoadDemo: (kind: "clean" | "suspect") => void;
  fxPaused?: boolean;
}

const DEPTH_MODES = [
  { depth: "10", label: "Depth 10", nps: "145k nodes/pos", eta: "~45s / 50 games", bar: 36, speedSec: 1.6 },
  { depth: "12", label: "Depth 12", nps: "410k nodes/pos", eta: "~1m 40s / 50 games", bar: 58, speedSec: 1.05 },
  { depth: "14", label: "Depth 14", nps: "1.1M nodes/pos", eta: "~3m 20s / 50 games", bar: 78, speedSec: 0.68 },
  { depth: "16", label: "Depth 16", nps: "2.8M nodes/pos", eta: "~7m 10s / 50 games", bar: 96, speedSec: 0.44 },
];

const THREAD_PROFILES = [0.42, 0.78, 0.64, 0.92, 0.56, 0.86, 0.71, 0.95];

const PIPELINE_SOURCES: Array<{
  id: ScanTab;
  title: string;
  endpoint: string;
  nodes: string[];
}> = [
  {
    id: "lichess",
    title: "Lichess NDJSON",
    endpoint: "lichess.org/api/games/user",
    nodes: ["NDJSON", "Parser", "WASM", "IndexedDB"],
  },
  {
    id: "chesscom",
    title: "Chess.com Archives",
    endpoint: "api.chess.com/pub/player",
    nodes: ["Archive", "Parser", "WASM", "IndexedDB"],
  },
  {
    id: "pgn",
    title: "Offline PGN Drop",
    endpoint: "Browser FileReader API",
    nodes: ["Local PGN", "Parser", "WASM", "IndexedDB"],
  },
];

const MICRO_SCATTER = [
  { x: 18, y: 74, suspect: false, label: "14...Be7 · 8.4s" },
  { x: 32, y: 66, suspect: false, label: "19.Rfd1 · 6.1s" },
  { x: 48, y: 58, suspect: false, label: "22...c5 · 4.8s" },
  { x: 64, y: 24, suspect: true, label: "25.Nxf7 · 1.2s" },
  { x: 74, y: 18, suspect: true, label: "27.Qg4 · 0.9s" },
  { x: 84, y: 14, suspect: true, label: "31.Rd7 · 1.1s" },
  { x: 91, y: 20, suspect: true, label: "34.Bxe6 · 1.4s" },
  { x: 26, y: 46, suspect: false, label: "11.a3 · 3.9s" },
  { x: 56, y: 40, suspect: false, label: "20...Qb6 · 3.3s" },
];

const TAIL_PARTICLES = [
  { offset: 8, delay: 0, dur: 2.2 },
  { offset: 18, delay: 0.5, dur: 1.9 },
  { offset: 29, delay: 0.9, dur: 2.4 },
  { offset: 41, delay: 1.3, dur: 1.8 },
  { offset: 54, delay: 0.3, dur: 2.1 },
];

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const EVAL_READOUTS = ["+0.00", "+0.34", "+1.18", "+2.45", "-0.12", "+0.82"];

export function BentoShowcase({
  selectedDepth,
  onSelectDepth,
  onSelectTab,
  onLoadDemo,
  fxPaused = false,
}: BentoShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const clipId = useId();
  const tailGradId = useId();
  const baseGradId = useId();

  const [sigmaProbe, setSigmaProbe] = useState<number>(2.15);
  const [hoveredDotIdx, setHoveredDotIdx] = useState<number>(4);
  const [pipeSource, setPipeSource] = useState<ScanTab>("lichess");
  const [imgBroken, setImgBroken] = useState(false);

  // Card 03 cursor coordinate readout & parallax
  const [photoCoord, setPhotoCoord] = useState<{
    active: boolean;
    x: number;
    y: number;
    sq: string;
    ev: string;
  }>({ active: false, x: 50, y: 50, sq: "g4", ev: "+0.00" });

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const photoScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.0]);

  const activeDepth = DEPTH_MODES.find((d) => d.depth === selectedDepth) ?? DEPTH_MODES[1];
  const activePipeline = PIPELINE_SOURCES.find((p) => p.id === pipeSource) ?? PIPELINE_SOURCES[0];
  const hoveredDot = MICRO_SCATTER[hoveredDotIdx] ?? MICRO_SCATTER[4];
  const hoveredDotX = (hoveredDot.x / 100) * 204 + 8;
  const hoveredDotY = (hoveredDot.y / 100) * 80 + 8;

  const probePercentile =
    sigmaProbe <= 0.5
      ? "58th percentile"
      : sigmaProbe <= 1.8
        ? "93rd percentile"
        : sigmaProbe <= 2.8
          ? "99.4th percentile"
          : "99.97th percentile";

  const thresholdX = Math.max(40, Math.min(254, 112 + sigmaProbe * 36));
  const gaussianPath = "M 12 125 C 48 124, 72 34, 112 34 C 152 34, 176 121, 268 125";
  const gaussianArea = `${gaussianPath} Z`;

  return (
    <section
      ref={sectionRef}
      id="bento-showcase"
      className="scroll-mt-28 mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6 sm:py-24"
    >
      <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="font-tech text-primary block mb-2">
            <ScrambleText text="System Architecture" scrambleOnHover />
          </span>
          <SplitHeading
            text="Built for statistical scrutiny, not guesswork."
            className="text-3xl sm:text-4xl max-w-[20ch]"
          />
        </div>
        <p className="max-w-[48ch] text-[15px] leading-[1.6] text-muted-foreground">
          Every module below runs live telemetry simulations wired directly to KnightWatch&apos;s
          multi-core WebAssembly engine pool and z-score calibration thresholds.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:auto-rows-[minmax(230px,auto)]">
        {/* Module 1 (Wide 2 cols): Interactive Stockfish WASM Pool + 8 Live Oscillating CPU Thread Bars */}
        <SpotlightTiltCard
          as="article"
          tilt
          maxTiltDeg={2.5}
          cursorLabel="PROBE"
          className="md:col-span-2 lg:col-span-2 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-6"
        >
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="font-tech text-muted-foreground block mb-1.5">
                <ScrambleText text="01" scrambleOnHover /> · Multi-Core WASM Pool
              </span>
              <h3 className="font-heading text-xl sm:text-2xl font-semibold tracking-[-0.025em]">
                Tune search depth before launch
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-[var(--well)] p-1">
              {DEPTH_MODES.map((item) => {
                const active = item.depth === activeDepth.depth;
                return (
                  <button
                    key={item.depth}
                    type="button"
                    data-cursor="PROBE"
                    onClick={() => onSelectDepth(item.depth)}
                    className={`rounded-md px-2.5 py-1 font-tech transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 border-t border-[var(--border-soft)] pt-5 items-end">
            <div className="sm:col-span-4">
              <span className="font-tech text-muted-foreground block">Search budget</span>
              <span className="mt-1 block font-mono text-lg font-semibold tabular-nums text-foreground">
                <ScrambleText key={`nps-${activeDepth.depth}`} text={activeDepth.nps} />
              </span>
            </div>
            <div className="sm:col-span-4">
              <span className="font-tech text-muted-foreground block">Projected runtime</span>
              <span className="mt-1 block font-mono text-lg font-semibold tabular-nums text-[var(--signal-teal)]">
                <ScrambleText key={`eta-${activeDepth.depth}`} text={activeDepth.eta} />
              </span>
            </div>

            {/* 8 Live CPU Thread Equalizer Bars */}
            <div className="sm:col-span-4 flex flex-col gap-2">
              <div className="flex items-center justify-between font-tech text-muted-foreground">
                <span>8 WASM threads</span>
                <span className="tabular-nums text-primary">{activeDepth.bar}%</span>
              </div>
              <div className="flex items-end gap-1.5 h-8 rounded-lg border border-[var(--border-soft)] bg-[var(--well)] px-2.5 py-1.5">
                {THREAD_PROFILES.map((peak, idx) => {
                  const minH = Math.max(18, Math.round(peak * activeDepth.bar * 0.45));
                  const maxH = Math.min(100, Math.round(peak * activeDepth.bar * 1.08));
                  return (
                    <motion.span
                      key={`${activeDepth.depth}-${idx}`}
                      className="flex-1 rounded-[2px]"
                      style={{
                        backgroundColor: idx % 3 === 0 ? "var(--primary)" : "var(--signal-teal)",
                        height: `${maxH}%`,
                      }}
                      animate={
                        fxPaused
                          ? { height: `${Math.round((minH + maxH) / 2)}%` }
                          : { height: [`${minH}%`, `${maxH}%`, `${minH}%`] }
                      }
                      transition={
                        fxPaused
                          ? { duration: 0.2 }
                          : {
                              duration: activeDepth.speedSec + (idx % 4) * 0.14,
                              repeat: Infinity,
                              ease: "easeInOut",
                              delay: idx * 0.08,
                            }
                      }
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </SpotlightTiltCard>

        {/* Module 2 (Tall 2 rows): Interactive Gaussian Baseline Monitor + Floating Particles + Laser Beam */}
        <SpotlightTiltCard
          as="article"
          tilt
          maxTiltDeg={2.5}
          cursorLabel="DIFF"
          className="lg:row-span-2 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-5"
        >
          <div className="relative z-10">
            <span className="font-tech text-muted-foreground block mb-1.5">
              <ScrambleText text="02" scrambleOnHover /> · Z-Score Calibration
            </span>
            <h3 className="font-heading text-xl sm:text-2xl font-semibold tracking-[-0.025em]">
              Deviation from peer human curve
            </h3>
          </div>

          <div className="relative z-10 rounded-xl border border-[var(--border-soft)] bg-[var(--well)] p-4">
            <svg viewBox="0 0 280 150" className="w-full h-36 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id={baseGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--signal-teal)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--signal-teal)" stopOpacity="0.03" />
                </linearGradient>
                <linearGradient id={tailGradId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#D2FF00" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#D2FF00" stopOpacity="0.14" />
                </linearGradient>
                <clipPath id={clipId}>
                  <rect x={thresholdX} y="0" width={Math.max(0, 280 - thresholdX)} height="130" />
                </clipPath>
              </defs>

              <line
                x1="12"
                y1="125"
                x2="268"
                y2="125"
                stroke="var(--chart-grid)"
                strokeWidth="1"
              />

              {/* Base human Gaussian distribution */}
              <path d={gaussianArea} fill={`url(#${baseGradId})`} />

              {/* Dynamic right-tail rejection region clipped cleanly at thresholdX */}
              <path
                d={gaussianArea}
                fill={`url(#${tailGradId})`}
                clipPath={`url(#${clipId})`}
              />

              {/* Subtle floating micro-particles inside the shaded rejection tail */}
              {!fxPaused && (
                <g clipPath={`url(#${clipId})`}>
                  {TAIL_PARTICLES.map((pt, i) => (
                    <motion.circle
                      key={i}
                      cx={Math.min(262, thresholdX + pt.offset)}
                      r={1.6}
                      fill="#D2FF00"
                      initial={{ cy: 123, opacity: 0 }}
                      animate={{ cy: [122, 74], opacity: [0, 0.9, 0] }}
                      transition={{
                        duration: pt.dur,
                        repeat: Infinity,
                        delay: pt.delay,
                        ease: "easeOut",
                      }}
                    />
                  ))}
                </g>
              )}

              <path
                d={gaussianPath}
                fill="none"
                stroke="var(--signal-teal)"
                strokeWidth="1.6"
              />

              {/* Clean GM marker (+0.26 sigma) */}
              <line
                x1="122"
                y1="24"
                x2="122"
                y2="125"
                stroke="var(--signal-teal)"
                strokeDasharray="3 3"
              />
              <circle cx="122" cy="36" r="3.8" fill="var(--signal-teal)" />

              {/* Glowing laser vertical beam + horizontal percentile shock-tick */}
              <line
                x1={thresholdX}
                y1="10"
                x2={thresholdX}
                y2="125"
                stroke="var(--primary)"
                strokeWidth="4"
                opacity="0.22"
              />
              <line
                x1={thresholdX}
                y1="10"
                x2={thresholdX}
                y2="125"
                stroke="var(--primary)"
                strokeWidth="1.6"
              />
              <line
                x1={thresholdX - 8}
                y1="16"
                x2={thresholdX + 8}
                y2="16"
                stroke="var(--primary)"
                strokeWidth="1.4"
              />
              <circle cx={thresholdX} cy="16" r="4.5" fill="var(--primary)" />
            </svg>

            <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums">
              <span className="text-muted-foreground">Rejection tail</span>
              <span className="normal-case font-semibold text-primary">
                +{sigmaProbe.toFixed(2)}σ · {probePercentile}
              </span>
            </div>

            <input
              type="range"
              min="0.2"
              max="3.8"
              step="0.05"
              value={sigmaProbe}
              onChange={(e) => setSigmaProbe(Number(e.target.value))}
              aria-label="Inspect standard deviation percentile"
              className="mt-3 w-full accent-[var(--primary)] cursor-pointer"
            />
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-2.5">
            <Button
              variant="outline"
              size="sm"
              data-cursor="INSPECT"
              onClick={() => onLoadDemo("clean")}
            >
              Clean · 22
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--signal-teal)]" />
            </Button>
            <MagneticButton radius={18} cursorLabel="INSPECT" className="w-full">
              <Button size="sm" onClick={() => onLoadDemo("suspect")} className="w-full">
                Suspect · 89
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </MagneticButton>
          </div>
        </SpotlightTiltCard>

        {/* Module 3 (1 col): Monochrome Observatory Visual + Mouse Coordinate Crosshair Readout */}
        <SpotlightTiltCard
          as="article"
          tilt
          maxTiltDeg={3.5}
          cursorLabel="INSPECT"
          className="relative overflow-hidden rounded-2xl border border-border bg-card min-h-[240px] flex flex-col justify-end group"
        >
          <div
            className="absolute inset-0"
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
              const file = FILES[Math.min(7, Math.floor(nx * 8))];
              const rank = 8 - Math.min(7, Math.floor(ny * 8));
              const ev = EVAL_READOUTS[(Math.floor(nx * 8) + Math.floor(ny * 8)) % EVAL_READOUTS.length];
              setPhotoCoord({
                active: true,
                x: nx * 100,
                y: ny * 100,
                sq: `${file}${rank}`,
                ev,
              });
            }}
            onPointerLeave={() =>
              setPhotoCoord((prev) => ({ ...prev, active: false }))
            }
          >
            {imgBroken ? (
              <div className="absolute inset-0 bg-[var(--well)]" />
            ) : (
              <motion.img
                src={heroObservatoryImg}
                alt="Chess pieces under calibrated studio rim lighting"
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
                style={{ y: photoY, scale: photoScale }}
                className="absolute inset-0 h-full w-full object-cover grayscale contrast-125 transition-[filter] duration-300 group-hover:contrast-150 will-change-transform"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/65 to-transparent" />
            {/* Monochrome-to-lime subtle edge rim on hover */}
            <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[inset_0_0_32px_rgba(210,255,0,0.16)]" />

            {/* Floating Crosshair Coordinate Readout */}
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded border border-[#D2FF00]/45 bg-[#050507]/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#D2FF00] transition-opacity duration-150 whitespace-nowrap"
              style={{
                left: `${Math.min(78, Math.max(22, photoCoord.x))}%`,
                top: `${Math.min(68, Math.max(24, photoCoord.y))}%`,
                opacity: photoCoord.active ? 1 : 0,
              }}
            >
              SQ: {photoCoord.sq} · EVAL: {photoCoord.ev}
            </div>
          </div>

          <div className="pointer-events-none relative z-10 p-6 space-y-3">
            <span className="font-tech text-[#D2FF00] block">
              <ScrambleText text="03" scrambleOnHover /> · Forensic Review
            </span>
            <p className="text-sm text-zinc-200 leading-relaxed max-w-[28ch]">
              Step through critical blunders, fast top-line finds, and live board variations.
            </p>
            <button
              type="button"
              data-cursor="SCAN"
              onClick={() => onSelectTab("pgn")}
              className="pointer-events-auto inline-flex items-center gap-1.5 font-tech text-white hover:text-[#D2FF00] transition-colors cursor-pointer"
            >
              Inspect local PGN
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </SpotlightTiltCard>

        {/* Module 4 (1 col): Clock Cadence Matrix with Pulsing Sonar Rings & Snapping Crosshair */}
        <SpotlightTiltCard
          as="article"
          tilt
          maxTiltDeg={3}
          cursorLabel="PROBE"
          className="rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-4"
        >
          <div className="relative z-10">
            <span className="font-tech text-muted-foreground block mb-1.5">
              <ScrambleText text="04" scrambleOnHover /> · Clock Cadence Matrix
            </span>
            <h3 className="font-heading text-xl font-semibold tracking-[-0.025em]">
              Sub-3s moves under tension
            </h3>
          </div>

          <div className="relative z-10 rounded-lg border border-[var(--border-soft)] bg-[var(--well)] p-3">
            <svg
              viewBox="0 0 220 96"
              className="w-full h-24 overflow-visible"
              role="img"
              aria-label="Move think time vs tension clusters"
            >
              {/* 3s threshold dashed line */}
              <line
                x1="8"
                y1="38"
                x2="212"
                y2="38"
                stroke="var(--signal-teal)"
                strokeDasharray="4 4"
                opacity="0.45"
              />

              {/* Snapping dashed X/Y crosshair guidelines on hovered dot */}
              <line
                x1={hoveredDotX}
                y1="4"
                x2={hoveredDotX}
                y2="92"
                stroke="var(--primary)"
                strokeDasharray="2 3"
                opacity="0.45"
              />
              <line
                x1="6"
                y1={hoveredDotY}
                x2="214"
                y2={hoveredDotY}
                stroke="var(--primary)"
                strokeDasharray="2 3"
                opacity="0.45"
              />

              {MICRO_SCATTER.map((dot, idx) => {
                const cx = (dot.x / 100) * 204 + 8;
                const cy = (dot.y / 100) * 80 + 8;
                const isSelected = idx === hoveredDotIdx;
                return (
                  <g key={dot.label}>
                    {/* Continuous pulsing sonar radar rings on bright lime sub-2s anomaly dots */}
                    {dot.suspect && !fxPaused && (
                      <motion.circle
                        cx={cx}
                        cy={cy}
                        fill="none"
                        stroke="#D2FF00"
                        strokeWidth="1"
                        initial={{ r: 4, opacity: 0.7 }}
                        animate={{ r: [4, 15], opacity: [0.65, 0] }}
                        transition={{
                          duration: 2.1,
                          repeat: Infinity,
                          delay: idx * 0.35,
                          ease: "easeOut",
                        }}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 5.2 : dot.suspect ? 4.2 : 3}
                      fill={dot.suspect ? "var(--primary)" : "var(--signal-teal)"}
                      opacity={isSelected || dot.suspect ? 0.96 : 0.68}
                      className="cursor-pointer transition-[r] duration-150"
                      onMouseEnter={() => setHoveredDotIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
            <div className="mt-1.5 font-mono text-[11px] tabular-nums text-muted-foreground truncate">
              {hoveredDot.label} ·{" "}
              {hoveredDot.suspect ? "tense fast match" : "human cadence"}
            </div>
          </div>
        </SpotlightTiltCard>

        {/* Module 5 (Full 3-col span): Zero-Server Pipeline with Animated SVG Circuit Packets */}
        <SpotlightTiltCard
          as="article"
          tilt={false}
          cursorLabel="SCAN"
          className="md:col-span-2 lg:col-span-3 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-5"
        >
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-tech text-muted-foreground block mb-1.5">
                <ScrambleText text="05" scrambleOnHover /> · Zero-Server Pipeline
              </span>
              <h3 className="font-heading text-xl sm:text-2xl font-semibold tracking-[-0.025em]">
                Everything computes inside this browser tab
              </h3>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-[var(--well)] p-1">
              {PIPELINE_SOURCES.map((src) => {
                const active = src.id === pipeSource;
                return (
                  <button
                    key={src.id}
                    type="button"
                    data-cursor="PROBE"
                    onClick={() => setPipeSource(src.id)}
                    className={`rounded-md px-3 py-1 font-tech transition-colors cursor-pointer ${
                      active
                        ? "bg-card text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {src.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated SVG Circuit Diagram + Data Packets */}
          <div className="relative z-10 rounded-xl border border-[var(--border-soft)] bg-[var(--well)] px-4 py-3.5 overflow-x-auto">
            <svg
              viewBox="0 0 720 48"
              className="w-full min-w-[520px] h-12"
              role="img"
              aria-label="Client-side pipeline data packets from source to IndexedDB"
            >
              <line
                x1="76"
                y1="24"
                x2="644"
                y2="24"
                stroke="var(--border)"
                strokeWidth="1.5"
              />
              {/* Traveling glowing packets */}
              {!fxPaused && (
                <>
                  <motion.circle
                    cy="24"
                    r="3.2"
                    fill="#D2FF00"
                    initial={{ cx: 76, opacity: 0 }}
                    animate={{ cx: [76, 644], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.circle
                    cy="24"
                    r="2.6"
                    fill="#7DF9FF"
                    initial={{ cx: 76, opacity: 0 }}
                    animate={{ cx: [76, 644], opacity: [0, 1, 1, 0] }}
                    transition={{
                      duration: 2.8,
                      delay: 1.4,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                </>
              )}

              {activePipeline.nodes.map((node, idx) => {
                const x = 76 + idx * 189.3;
                return (
                  <g key={node}>
                    {!fxPaused && (
                      <motion.circle
                        cx={x}
                        cy="24"
                        fill="none"
                        stroke={idx === 2 ? "#D2FF00" : "#7DF9FF"}
                        strokeWidth="1"
                        initial={{ r: 6, opacity: 0 }}
                        animate={{ r: [6, 13], opacity: [0, 0.7, 0] }}
                        transition={{
                          duration: 2.8,
                          delay: idx * 0.7,
                          repeat: Infinity,
                          ease: "easeOut",
                        }}
                      />
                    )}
                    <rect
                      x={x - 52}
                      y="10"
                      width="104"
                      height="28"
                      rx="6"
                      fill="var(--card)"
                      stroke="var(--border)"
                    />
                    <text
                      x={x}
                      y="28"
                      textAnchor="middle"
                      className="fill-foreground font-mono text-[10.5px] uppercase tracking-[0.06em]"
                    >
                      {node}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="font-mono text-xs tabular-nums text-[var(--signal-teal)]">
              {activePipeline.endpoint}
            </span>
            <MagneticButton radius={18} cursorLabel="OPEN">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSelectTab(activePipeline.id)}
                className="shrink-0"
              >
                Open {activePipeline.title}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </MagneticButton>
          </div>
        </SpotlightTiltCard>
      </div>
    </section>
  );
}
