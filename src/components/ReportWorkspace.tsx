import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Download, FileCode2, FileSpreadsheet, FileUp, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { downloadCsv, downloadHtml, downloadJson } from "@/lib/export";
import type { GameMetrics, Report } from "@/lib/types";
import { ComponentZProfile } from "./ComponentZProfile";
import { CriticalMoments } from "./CriticalMoments";
import { GameSignalChart } from "./GameSignalChart";
import { GamesLedger } from "./GamesLedger";
import { SummaryDeck } from "./SummaryDeck";
import { TimingAnalysis } from "./TimingAnalysis";

type ReportSection = "all" | "signals" | "timing" | "games";

interface ReportWorkspaceProps {
  report: Report;
  onImportJson: (file: File) => void;
  onNewScan: () => void;
  onOpenGame: (game: GameMetrics, ply?: number) => void;
}

const SECTION_TABS: Array<{ id: ReportSection; label: string }> = [
  { id: "all", label: "Full dossier" },
  { id: "signals", label: "Signal profile" },
  { id: "timing", label: "Timing & moments" },
  { id: "games", label: "Games ledger" },
];

export function ReportWorkspace({
  report,
  onImportJson,
  onNewScan,
  onOpenGame,
}: ReportWorkspaceProps) {
  const [section, setSection] = useState<ReportSection>("all");
  const importRef = useRef<HTMLInputElement>(null);

  const meta = report.meta || {};
  const metrics = report.summary.metrics || {};
  const profile = (report.profile || {}) as Record<string, unknown>;
  const title = String(meta.username || profile.username || "Player report");

  const speedText = Object.entries(meta.speeds || {})
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([speed, count]) => `${speed} ×${count}`)
    .join(" · ");
  const dateRange =
    meta.date_min && meta.date_max ? `${meta.date_min} → ${meta.date_max}` : "date range unknown";
  const subtitle = `${metrics.games || 0} game${Number(metrics.games) === 1 ? "" : "s"} · ${dateRange} · ${speedText || "mixed time controls"}`;

  const showSignals = section === "all" || section === "signals";
  const showTiming = section === "all" || section === "timing";
  const showGames = section === "all" || section === "games";

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5 pt-2"
    >
      {meta.demo_label && (
        <div className="rounded-lg border border-primary/35 bg-primary/[0.07] px-4 py-2.5 text-xs font-medium text-primary">
          Demo report — {String(meta.demo_label)}
        </div>
      )}

      {/* Report Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-soft)] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-widest uppercase text-primary">
            Forensic Report
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.035em] mt-0.5">
            {title}
          </h2>
          <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => downloadJson(report)}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => downloadCsv(report)}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => downloadHtml(report)}>
            <FileCode2 className="h-3.5 w-3.5" />
            Export HTML
          </Button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = "";
            }}
          />
          <Button variant="ghost" size="sm" onClick={() => importRef.current?.click()}>
            <FileUp className="h-3.5 w-3.5" />
            Import JSON
          </Button>
          <Button size="sm" onClick={onNewScan}>
            <RotateCcw className="h-3.5 w-3.5" />
            New scan
          </Button>
        </div>
      </div>

      {/* Section Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-[var(--well)] p-1 overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Report sections"
        >
          {SECTION_TABS.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <SummaryDeck report={report} />

      {showSignals && (
        <>
          <ComponentZProfile summary={report.summary} />
          <GameSignalChart games={report.games || []} onSelectGame={(g) => onOpenGame(g)} />
        </>
      )}

      {showTiming && (
        <>
          <TimingAnalysis
            games={report.games || []}
            onSelectMove={(g, ply) => onOpenGame(g, ply)}
          />
          <CriticalMoments report={report} onSelectMove={(g, ply) => onOpenGame(g, ply)} />
        </>
      )}

      {showGames && (
        <GamesLedger games={report.games || []} onSelectGame={(g) => onOpenGame(g)} />
      )}

      <p className="mx-auto max-w-[74ch] pt-3 text-center text-xs leading-relaxed text-muted-foreground">
        {String(meta.disclaimer || "Statistical screening only — not proof of cheating.")}
      </p>
    </motion.section>
  );
}
