import { useId, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";

import heroObservatoryImg from "@/assets/images/hero_chess_observatory_1797141668682.jpg";
import { Button } from "@/components/ui/button";
import type { ScanTab } from "./Header";
import { MagneticButton } from "./MagneticButton";
import { SplitHeading } from "./SplitHeading";

interface BentoShowcaseProps {
  selectedDepth: string;
  onSelectDepth: (depth: string) => void;
  onSelectTab: (tab: ScanTab) => void;
  onLoadDemo: (kind: "clean" | "suspect") => void;
}

const DEPTH_MODES = [
  { depth: "10", label: "Depth 10", nps: "145k nodes/pos", eta: "~45s / 50 games", bar: 36 },
  { depth: "12", label: "Depth 12", nps: "410k nodes/pos", eta: "~1m 40s / 50 games", bar: 58 },
  { depth: "14", label: "Depth 14", nps: "1.1M nodes/pos", eta: "~3m 20s / 50 games", bar: 78 },
  { depth: "16", label: "Depth 16", nps: "2.8M nodes/pos", eta: "~7m 10s / 50 games", bar: 96 },
];

const PIPELINE_SOURCES: Array<{
  id: ScanTab;
  title: string;
  endpoint: string;
  flow: string[];
}> = [
  {
    id: "lichess",
    title: "Lichess NDJSON",
    endpoint: "lichess.org/api/games/user",
    flow: ["Streaming NDJSON", "Clock [%clk] Parser", "Existing Eval Reuse"],
  },
  {
    id: "chesscom",
    title: "Chess.com Archives",
    endpoint: "api.chess.com/pub/player",
    flow: ["12-Month Window", "PGN Header Split", "Rating Calibration"],
  },
  {
    id: "pgn",
    title: "Offline PGN Drop",
    endpoint: "Browser FileReader API",
    flow: ["Zero Network Calls", "Multi-Game Split", "Local IndexedDB"],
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

export function BentoShowcase({
  selectedDepth,
  onSelectDepth,
  onSelectTab,
  onLoadDemo,
}: BentoShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const clipId = useId();
  const tailGradId = useId();
  const baseGradId = useId();

  const [sigmaProbe, setSigmaProbe] = useState<number>(2.15);
  const [hoveredDot, setHoveredDot] = useState<string>("27.Qg4 · 0.9s · 74% tension");
  const [pipeSource, setPipeSource] = useState<ScanTab>("lichess");
  const [imgBroken, setImgBroken] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const photoScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.0]);

  const activeDepth = DEPTH_MODES.find((d) => d.depth === selectedDepth) ?? DEPTH_MODES[1];
  const activePipeline = PIPELINE_SOURCES.find((p) => p.id === pipeSource) ?? PIPELINE_SOURCES[0];

  const probePercentile =
    sigmaProbe <= 0.5
      ? "58th percentile"
      : sigmaProbe <= 1.8
        ? "93rd percentile"
        : sigmaProbe <= 2.8
          ? "99.4th percentile"
          : "99.97th percentile";

  // SVG coordinate for interactive Gaussian threshold marker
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
          <span className="font-tech text-primary block mb-2">System Architecture</span>
          <SplitHeading
            text="Built for statistical scrutiny, not guesswork."
            className="text-3xl sm:text-4xl max-w-[20ch]"
          />
        </div>
        <p className="max-w-[48ch] text-[15px] leading-[1.6] text-muted-foreground">
          Every module below inspects a live operational dimension of KnightWatch—from multi-core
          WebAssembly search budgets to rating-adjusted standard deviation bounds.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:auto-rows-[minmax(230px,auto)]">
        {/* Module 1 (Wide 2 cols): Interactive Stockfish WASM Budget Controller */}
        <article className="md:col-span-2 lg:col-span-2 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="font-tech text-muted-foreground block mb-1.5">
                01 · Multi-Core WASM Pool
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[var(--border-soft)] pt-5">
            <div>
              <span className="font-tech text-muted-foreground block">Search budget</span>
              <span className="mt-1 block font-mono text-lg font-semibold tabular-nums text-foreground">
                {activeDepth.nps}
              </span>
            </div>
            <div>
              <span className="font-tech text-muted-foreground block">Projected runtime</span>
              <span className="mt-1 block font-mono text-lg font-semibold tabular-nums text-[var(--signal-teal)]">
                {activeDepth.eta}
              </span>
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between font-tech text-muted-foreground">
                <span>Compute load</span>
                <span className="tabular-nums text-foreground">{activeDepth.bar}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--well)]">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${activeDepth.bar}%` }}
                />
              </div>
            </div>
          </div>
        </article>

        {/* Module 2 (Tall 2 rows): Interactive Gaussian Baseline Monitor with Dynamic Rejection Tail */}
        <article className="lg:row-span-2 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-5">
          <div>
            <span className="font-tech text-muted-foreground block mb-1.5">
              02 · Z-Score Calibration
            </span>
            <h3 className="font-heading text-xl sm:text-2xl font-semibold tracking-[-0.025em]">
              Deviation from peer human curve
            </h3>
          </div>

          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--well)] p-4">
            <svg viewBox="0 0 280 150" className="w-full h-36 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id={baseGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--signal-teal)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--signal-teal)" stopOpacity="0.03" />
                </linearGradient>
                <linearGradient id={tailGradId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#D2FF00" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#D2FF00" stopOpacity="0.12" />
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

              {/* Interactive threshold marker */}
              <line
                x1={thresholdX}
                y1="14"
                x2={thresholdX}
                y2="125"
                stroke="var(--primary)"
                strokeWidth="1.5"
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

          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="outline" size="sm" onClick={() => onLoadDemo("clean")}>
              Clean · 22
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--signal-teal)]" />
            </Button>
            <MagneticButton radius={8} className="w-full">
              <Button size="sm" onClick={() => onLoadDemo("suspect")} className="w-full">
                Suspect · 89
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </MagneticButton>
          </div>
        </article>

        {/* Module 3 (1 col): Monochrome Observatory Visual + PGN Jump */}
        <article className="relative overflow-hidden rounded-2xl border border-border bg-card min-h-[240px] flex flex-col justify-end group">
          {imgBroken ? (
            <div className="absolute inset-0 bg-[var(--well)]" />
          ) : (
            <motion.img
              src={heroObservatoryImg}
              alt="Chess pieces under calibrated studio rim lighting"
              referrerPolicy="no-referrer"
              onError={() => setImgBroken(true)}
              style={{ y: photoY, scale: photoScale }}
              className="absolute inset-0 h-full w-full object-cover grayscale contrast-125 will-change-transform"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/65 to-transparent" />
          <div className="relative z-10 p-6 space-y-3">
            <span className="font-tech text-[#D2FF00] block">03 · Forensic Review</span>
            <p className="text-sm text-zinc-200 leading-relaxed max-w-[28ch]">
              Step through critical blunders, fast top-line finds, and live board variations.
            </p>
            <button
              type="button"
              onClick={() => onSelectTab("pgn")}
              className="inline-flex items-center gap-1.5 font-tech text-white hover:text-[#D2FF00] transition-colors cursor-pointer"
            >
              Inspect local PGN
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>

        {/* Module 4 (1 col): Clock Cadence & Tension Matrix */}
        <article className="rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-4">
          <div>
            <span className="font-tech text-muted-foreground block mb-1.5">
              04 · Clock Cadence Matrix
            </span>
            <h3 className="font-heading text-xl font-semibold tracking-[-0.025em]">
              Sub-3s moves under tension
            </h3>
          </div>

          <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--well)] p-3">
            <svg
              viewBox="0 0 220 96"
              className="w-full h-24"
              role="img"
              aria-label="Move think time vs tension clusters"
            >
              <line
                x1="8"
                y1="38"
                x2="212"
                y2="38"
                stroke="var(--signal-teal)"
                strokeDasharray="4 4"
                opacity="0.5"
              />
              {MICRO_SCATTER.map((dot) => (
                <circle
                  key={dot.label}
                  cx={(dot.x / 100) * 204 + 8}
                  cy={(dot.y / 100) * 80 + 8}
                  r={dot.suspect ? 4.2 : 3}
                  fill={dot.suspect ? "var(--primary)" : "var(--signal-teal)"}
                  opacity={dot.suspect ? 0.95 : 0.65}
                  className="cursor-pointer transition-transform hover:scale-125"
                  onMouseEnter={() =>
                    setHoveredDot(
                      `${dot.label} · ${dot.suspect ? "tense fast match" : "human cadence"}`,
                    )
                  }
                />
              ))}
            </svg>
            <div className="mt-1.5 font-mono text-[11px] tabular-nums text-muted-foreground truncate">
              {hoveredDot}
            </div>
          </div>
        </article>

        {/* Module 5 (Full 3-col span on desktop): Zero-Knowledge Browser Pipeline Switcher */}
        <article className="md:col-span-2 lg:col-span-3 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-tech text-muted-foreground block mb-1.5">
                05 · Zero-Server Pipeline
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[var(--border-soft)] pt-4">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
              <span className="text-[var(--signal-teal)]">{activePipeline.endpoint}</span>
              {activePipeline.flow.map((step) => (
                <span key={step} className="text-muted-foreground">
                  → {step}
                </span>
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onSelectTab(activePipeline.id)}
              className="shrink-0"
            >
              Open {activePipeline.title}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </article>
      </div>
    </section>
  );
}
