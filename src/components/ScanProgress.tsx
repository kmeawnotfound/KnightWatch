import { useEffect, useRef } from "react";
import { XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { JobSnapshot } from "@/lib/types";
import { fmtDuration, titleCase } from "@/ui/format";

const PHASE_LABELS: Record<string, string> = {
  queued: "Queued",
  profile: "Profile",
  fetching: "Downloading",
  parsing: "Parsing",
  engine: "Engine",
  analyzing: "Analysing",
  scoring: "Scoring",
  done: "Complete",
  error: "Error",
  cancelled: "Cancelled",
};

const STAGES = [
  { id: "profile", label: "Profile" },
  { id: "fetching", label: "Download" },
  { id: "engine", label: "Engine" },
  { id: "analyzing", label: "Analyse" },
  { id: "scoring", label: "Score" },
];

interface ScanProgressProps {
  job: JobSnapshot | null;
  onCancel: () => void;
}

export function ScanProgress({ job, onCancel }: ScanProgressProps) {
  const logEndRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollTop = logEndRef.current.scrollHeight;
    }
  }, [job?.logs?.length]);

  const progress = job?.progress;
  const phase = job?.phase || job?.status || "queued";
  const percent = Math.max(0, Math.min(100, Math.round(Number(progress?.percent) || 0)));
  const sourceName = job?.kind === "chesscom" ? "Chess.com" : "Lichess";

  let title = "Preparing the browser engine…";
  if (phase === "queued") title = "Waiting for a free analysis slot…";
  else if (phase === "profile") title = `Loading the ${sourceName} profile…`;
  else if (phase === "fetching") title = `Downloading games from ${sourceName}…`;
  else if (phase === "parsing") title = "Parsing PGN…";
  else if (phase === "engine") title = "Loading Stockfish WASM…";
  else if (phase === "analyzing") {
    title = progress?.current_game
      ? `Analysing game ${progress.analyzed || 0} of ${progress.total_games || "?"}…`
      : "Analysing positions…";
  } else if (phase === "scoring") title = "Building the forensic report…";
  else if (phase === "done") title = "Report ready";
  else if (phase === "error") title = "Scan failed";
  else if (phase === "cancelled") title = "Scan cancelled";

  let countText = "0 games";
  if (phase === "fetching") {
    countText = progress?.total_hint
      ? `${progress.fetched || 0} of ~${progress.total_hint} games downloaded`
      : `${progress?.fetched || 0} games downloaded`;
  } else if (phase === "analyzing") {
    countText = `${progress?.analyzed || 0} / ${progress?.total_games || 0} games analysed`;
  } else if (phase === "done") {
    countText = `${progress?.total_games || progress?.fetched || 0} games processed`;
  }

  let eta = progress?.eta_seconds ?? null;
  if (phase === "fetching" && progress?.total_hint && progress?.fetched && job?.started_at) {
    const elapsed = (Date.now() - new Date(job.started_at).getTime()) / 1000;
    eta = (elapsed / Math.max(progress.fetched, 1)) * (progress.total_hint - progress.fetched);
  }

  const mappedPhase = phase === "parsing" ? "fetching" : phase;
  const activeIdx =
    mappedPhase === "done" ? STAGES.length : STAGES.findIndex((s) => s.id === mappedPhase);

  const logs = (job?.logs || []).slice(-12);

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-border bg-card p-5 sm:p-6 mb-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold tracking-wider uppercase text-primary">
            {PHASE_LABELS[phase] || titleCase(phase)}
          </span>
          <h3 className="font-heading text-xl font-semibold tracking-[-0.025em] mt-0.5">{title}</h3>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-2xl font-bold tabular-nums text-primary">
            {percent}%
          </span>
          <Button variant="ghost" size="xs" onClick={onCancel}>
            <XCircle className="h-3.5 w-3.5" />
            Cancel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 mt-5 mb-3">
        {STAGES.map((stage, idx) => {
          const isDone = activeIdx >= 0 && idx < activeIdx;
          const isActive = idx === activeIdx;
          return (
            <div
              key={stage.id}
              className={`border-t-2 pt-2 text-xs transition-colors ${
                isActive
                  ? "border-primary text-primary font-semibold"
                  : isDone
                    ? "border-[var(--signal-teal)] text-muted-foreground"
                    : "border-border text-muted-foreground/60"
              }`}
            >
              {stage.label}
            </div>
          );
        })}
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full border border-[var(--border-soft)] bg-[var(--well)] mb-3">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-[var(--signal-teal)] transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-4 font-mono text-xs tabular-nums text-muted-foreground">
        <span>{countText}</span>
        <span>{eta && eta > 1 ? `~${fmtDuration(eta)} remaining` : ""}</span>
      </div>

      {logs.length > 0 && (
        <ul
          ref={logEndRef}
          className="mt-4 max-h-32 overflow-y-auto rounded-lg border border-[var(--border-soft)] bg-[var(--well)] px-3.5 py-2.5 font-mono text-[11.5px] text-muted-foreground space-y-1"
        >
          {logs.map((entry, idx) => (
            <li
              key={`${entry.ts}-${idx}`}
              className={idx === logs.length - 1 ? "text-foreground" : ""}
            >
              {entry.ts ? entry.ts.slice(11, 19) : ""} {entry.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
