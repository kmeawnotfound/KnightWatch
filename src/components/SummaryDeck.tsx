import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";

import type { Report } from "@/lib/types";
import { fmtInt, fmtNumber, fmtPct, scoreColor } from "@/ui/format";

function engineLabel(mode: unknown, depth: unknown, sources: unknown): string {
  const counts = (sources || {}) as Record<string, unknown>;
  const lichess = Number(counts.lichess || 0);
  const local = Number(counts.stockfish || 0);
  if (mode === "stockfish" && lichess > 0 && local > 0) {
    return `Stockfish · depth ${depth || "?"} + Lichess (${fmtInt(lichess)})`;
  }
  if (mode === "stockfish") return `Stockfish WASM · depth ${depth || "?"}`;
  if (mode === "cloud") return "Lichess cloud eval";
  if (mode === "lichess") return "Existing Lichess analysis";
  if (mode === "pgn") return "PGN annotations + engine";
  return "Mixed / auto";
}

interface SummaryDeckProps {
  report: Report;
}

export function SummaryDeck({ report }: SummaryDeckProps) {
  const meta = report.meta || {};
  const summary = report.summary;
  const metrics = summary.metrics || {};
  const profile = (report.profile || {}) as Record<string, unknown>;

  const targetScore = Math.max(0, Math.min(100, Math.round(Number(summary.score) || 0)));
  const color = scoreColor(targetScore);
  const [displayScore, setDisplayScore] = useState(0);
  const [dashOffset, setDashOffset] = useState(439.82);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || targetScore === 0) {
      setDisplayScore(targetScore);
      setDashOffset(439.82 * (1 - targetScore / 100));
      return;
    }
    setDisplayScore(0);
    setDashOffset(439.82);
    const frameId = window.requestAnimationFrame(() => {
      setDashOffset(439.82 * (1 - targetScore / 100));
    });
    const start = performance.now();
    const duration = 720;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(targetScore * eased));
      if (t < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [targetScore]);

  const metricCells = [
    {
      label: "Avg. centipawn loss",
      value: metrics.acpl === null || metrics.acpl === undefined ? "—" : fmtNumber(metrics.acpl, 1),
      sub: metrics.expected_acpl ? `expected ~${fmtNumber(metrics.expected_acpl, 0)}` : "no engine data",
    },
    {
      label: "Accuracy",
      value: fmtPct(metrics.accuracy, 1),
      sub: metrics.expected_accuracy ? `expected ~${fmtPct(metrics.expected_accuracy, 0)}` : "",
    },
    {
      label: "Top-move match",
      value:
        metrics.top_match === null || metrics.top_match === undefined
          ? "—"
          : fmtPct(metrics.top_match, 1),
      sub:
        metrics.top_match === null || metrics.top_match === undefined
          ? "local engine only"
          : `expected ~${fmtPct(metrics.expected_top_match, 0)}`,
    },
    {
      label: "Fast-move accuracy",
      value:
        metrics.fast_accuracy === null || metrics.fast_accuracy === undefined
          ? "—"
          : fmtPct(metrics.fast_accuracy, 1),
      sub:
        metrics.slow_accuracy !== null && metrics.slow_accuracy !== undefined
          ? `slower moves ${fmtPct(metrics.slow_accuracy, 1)}`
          : `${fmtInt(metrics.fast_moves)} fast moves`,
    },
    {
      label: "Performance",
      value:
        metrics.performance === null || metrics.performance === undefined
          ? "—"
          : fmtInt(metrics.performance),
      sub: metrics.avg_rating ? `own rating ${fmtInt(metrics.avg_rating)}` : "",
    },
    {
      label: "Games analysed",
      value: fmtInt(metrics.games_analyzed || metrics.games || 0),
      sub: `${fmtInt(metrics.analyzed_moves || 0)} moves evaluated`,
    },
  ];

  const sourceLabel =
    meta.source === "pgn"
      ? "PGN import"
      : meta.source === "demo"
        ? "Demo fixture"
        : meta.source === "chesscom"
          ? "Chess.com"
          : "Lichess";

  const playerName = String(profile.username || meta.username || "—");
  const playerUrl = profile.url ? String(profile.url) : null;

  const engineCoverage = Math.round(Math.max(0, Math.min(1, Number(meta.engine_coverage) || 0)) * 100);
  const clockCoverage = Math.round(Math.max(0, Math.min(1, Number(meta.time_coverage) || 0)) * 100);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Composite Signal Gauge */}
      <div className="lg:col-span-3 rounded-xl border border-border bg-card p-5 flex flex-col items-center justify-center">
        <div className="relative h-44 w-44">
          <svg
            viewBox="0 0 180 180"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`Composite signal score ${targetScore} out of 100`}
          >
            <circle
              cx="90"
              cy="90"
              r="79"
              fill="none"
              stroke="var(--border)"
              strokeWidth="2"
              strokeDasharray="1.5 7.2"
            />
            <circle
              cx="90"
              cy="90"
              r="70"
              fill="none"
              stroke="var(--well)"
              strokeWidth="11"
            />
            <circle
              cx="90"
              cy="90"
              r="70"
              fill="none"
              stroke={color}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray="439.82"
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 750ms cubic-bezier(0.16, 1, 0.3, 1)" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="flex items-baseline">
              <span className="font-mono text-4xl font-bold tracking-tight tabular-nums">
                {displayScore}
              </span>
              <span className="ml-1 font-mono text-xs text-muted-foreground">/ 100</span>
            </div>
          </div>
        </div>

        <div className="mt-2 text-center space-y-1">
          <div className="text-base font-bold" style={{ color }}>
            {summary.verdict || "—"}
          </div>
          <div className="font-mono text-xs tabular-nums text-muted-foreground">
            Confidence {summary.confidence_label || "—"} ·{" "}
            {Math.round((summary.confidence || 0) * 100)}%
          </div>
        </div>
        <p className="mt-3 text-[11.5px] text-muted-foreground">
          Statistical signal, not proof.
        </p>
      </div>

      {/* 6-Cell Metrics Ledger */}
      <div className="lg:col-span-5 rounded-xl border border-border bg-card overflow-hidden grid grid-cols-2 sm:grid-cols-3">
        {metricCells.map((cell, idx) => (
          <div
            key={cell.label}
            className={`flex flex-col justify-center p-4 sm:p-5 border-[var(--border-soft)] ${
              idx % 3 !== 2 ? "sm:border-r" : ""
            } ${idx % 2 === 0 ? "border-r sm:border-r-0" : ""} ${
              idx < 3 ? "sm:border-b" : ""
            } ${idx < 4 ? "border-b sm:border-b-0" : ""}`}
          >
            <span className="text-xs font-medium text-muted-foreground truncate">
              {cell.label}
            </span>
            <span className="mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {cell.value}
            </span>
            {cell.sub && (
              <span className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground truncate">
                {cell.sub}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Scan Dossier */}
      <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Scan dossier</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
            <dt className="text-muted-foreground">Player</dt>
            <dd className="text-right font-medium truncate">
              {playerUrl ? (
                <a
                  href={playerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  {playerName}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                playerName
              )}
            </dd>

            <dt className="text-muted-foreground">Source</dt>
            <dd className="text-right text-foreground">{sourceLabel}</dd>

            <dt className="text-muted-foreground">Engine</dt>
            <dd className="text-right font-mono tabular-nums text-foreground truncate">
              {engineLabel(meta.engine_mode, meta.engine_depth, meta.analysis_sources)}
            </dd>

            <dt className="text-muted-foreground">Games</dt>
            <dd className="text-right font-mono tabular-nums text-foreground">
              {fmtInt(meta.games_total)} total · {fmtInt(meta.games_analyzed)} analysed
            </dd>

            <dt className="text-muted-foreground">Moves</dt>
            <dd className="text-right font-mono tabular-nums text-foreground">
              {fmtInt(meta.moves_analyzed)} eval · {fmtInt(meta.timed_moves)} timed
            </dd>

            <dt className="text-muted-foreground">Avg. rating</dt>
            <dd className="text-right font-mono tabular-nums text-foreground">
              {fmtInt(meta.avg_rating)}
            </dd>

            <dt className="text-muted-foreground">Generated</dt>
            <dd className="text-right font-mono tabular-nums text-muted-foreground truncate">
              {String(meta.generated_at || "")
                .replace("T", " ")
                .replace("+00:00", " UTC") || "—"}
            </dd>
          </dl>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[var(--border-soft)] space-y-2.5">
          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[11px] tabular-nums text-muted-foreground">
              <span>Engine coverage</span>
              <span>
                {engineCoverage}% of games
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--well)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--signal-teal)] to-primary"
                style={{ width: `${engineCoverage}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[11px] tabular-nums text-muted-foreground">
              <span>Clock coverage</span>
              <span>{clockCoverage}% of moves</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--well)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--signal-teal)] to-primary"
                style={{ width: `${clockCoverage}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
