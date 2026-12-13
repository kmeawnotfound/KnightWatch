import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, GitCompareArrows, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadJson } from "@/lib/export";
import { deleteReport, listReports, loadReport, type StoredReportInfo } from "@/lib/storage";
import type { Report } from "@/lib/types";
import { fmtInt, fmtNumber, fmtPct, scoreColor } from "@/ui/format";

interface LibraryModalProps {
  open: boolean;
  onClose: () => void;
  onOpenReport: (id: string, report: Report) => void;
}

function reportLabel(report: Report): string {
  const name = String(report.meta?.username || "Unknown");
  const date = String(report.meta?.generated_at || "").slice(0, 10);
  return date ? `${name} · ${date}` : name;
}

function numberDelta(a: unknown, b: unknown): number | null {
  if (a === null || a === undefined || b === null || b === undefined) return null;
  if (Number.isNaN(Number(a)) || Number.isNaN(Number(b))) return null;
  return Number(b) - Number(a);
}

function signed(value: number | null, digits: number): string {
  if (value === null || value === undefined) return "—";
  if (Math.abs(value) < 0.0001) return "0";
  return `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;
}

export function LibraryModal({ open, onClose, onOpenReport }: LibraryModalProps) {
  const [entries, setEntries] = useState<StoredReportInfo[]>([]);
  const [selection, setSelection] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [comparing, setComparing] = useState<[Report, Report] | null>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await listReports();
      setEntries(list);
    } catch {
      setEntries([]);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setSelection([]);
      setConfirmDeleteId(null);
      setComparing(null);
      void refresh();
    }
  }, [open, refresh]);

  const handleOpen = async (id: string) => {
    const report = await loadReport(id);
    if (!report) {
      toast.error("That report is no longer stored in this browser.");
      return;
    }
    onOpenReport(id, report);
    onClose();
  };

  const handleExport = async (id: string) => {
    const report = await loadReport(id);
    if (!report) {
      toast.error("That report is no longer stored in this browser.");
      return;
    }
    downloadJson(report);
  };

  const handleDelete = async (id: string) => {
    await deleteReport(id);
    setSelection((prev) => prev.filter((item) => item !== id));
    setConfirmDeleteId(null);
    await refresh();
    toast.success("Report deleted");
  };

  const handleCompare = async () => {
    if (selection.length !== 2) return;
    const [first, second] = await Promise.all(selection.map((id) => loadReport(id)));
    if (!first || !second) {
      toast.error("One of the selected reports is no longer available.");
      return;
    }
    setComparing([first, second]);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader className="pr-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-[11px] font-semibold tracking-wider uppercase text-primary">
                Local Archive
              </span>
              <DialogTitle className="mt-0.5">Saved reports</DialogTitle>
              <DialogDescription>
                Reports live in this browser&apos;s IndexedDB. Select any two to compare component
                deltas.
              </DialogDescription>
            </div>
            {!comparing && selection.length === 2 && (
              <Button size="sm" onClick={() => void handleCompare()}>
                <GitCompareArrows className="h-3.5 w-3.5" />
                Compare selected
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="overflow-y-auto p-5 sm:p-6">
          {comparing ? (
            <CompareView
              first={comparing[0]}
              second={comparing[1]}
              onBack={() => setComparing(null)}
            />
          ) : !entries.length ? (
            <div className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              No saved reports yet. Run a scan or import a JSON report.
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-[var(--well)] divide-y divide-[var(--border-soft)]">
              {entries.map((entry) => {
                const isSelected = selection.includes(entry.id);
                const isConfirming = confirmDeleteId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Checkbox
                        checked={isSelected}
                        aria-label={`Select ${entry.username} for comparison`}
                        className="mt-1"
                        onCheckedChange={(checked) => {
                          setSelection((prev) => {
                            if (checked) {
                              if (prev.includes(entry.id)) return prev;
                              return prev.length >= 2 ? [prev[1], entry.id] : [...prev, entry.id];
                            }
                            return prev.filter((item) => item !== entry.id);
                          });
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <strong className="text-sm font-semibold text-foreground">
                            {entry.username || "Unknown player"}
                          </strong>
                          <span
                            className="font-mono text-xs font-bold tabular-nums"
                            style={{ color: scoreColor(entry.score) }}
                          >
                            {Math.round(entry.score)}/100
                          </span>
                          <span className="text-xs text-muted-foreground">
                            · {entry.verdict || "—"}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11.5px] tabular-nums text-muted-foreground">
                          {fmtInt(entry.games)} games · {entry.confidence_label || "—"} confidence ·
                          saved{" "}
                          {entry.saved_at ? new Date(entry.saved_at).toLocaleString() : "unknown"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                      <Button variant="secondary" size="xs" onClick={() => void handleOpen(entry.id)}>
                        Open
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => void handleExport(entry.id)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export
                      </Button>
                      {isConfirming ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="destructive"
                            size="xs"
                            onClick={() => void handleDelete(entry.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setConfirmDeleteId(entry.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CompareView({
  first,
  second,
  onBack,
}: {
  first: Report;
  second: Report;
  onBack: () => void;
}) {
  const mA = first.summary.metrics || {};
  const mB = second.summary.metrics || {};

  const rows: Array<[string, string, string, string]> = [
    [
      "Score",
      String(Math.round(first.summary.score)),
      String(Math.round(second.summary.score)),
      signed(second.summary.score - first.summary.score, 0),
    ],
    ["Verdict", first.summary.verdict || "—", second.summary.verdict || "—", ""],
    [
      "Confidence",
      `${first.summary.confidence_label || "—"} (${Math.round((first.summary.confidence || 0) * 100)}%)`,
      `${second.summary.confidence_label || "—"} (${Math.round((second.summary.confidence || 0) * 100)}%)`,
      "",
    ],
    ["Games", fmtInt(mA.games), fmtInt(mB.games), signed(numberDelta(mA.games, mB.games), 0)],
    [
      "Analysed moves",
      fmtInt(mA.analyzed_moves),
      fmtInt(mB.analyzed_moves),
      signed(numberDelta(mA.analyzed_moves, mB.analyzed_moves), 0),
    ],
    ["ACPL", fmtNumber(mA.acpl, 1), fmtNumber(mB.acpl, 1), signed(numberDelta(mA.acpl, mB.acpl), 1)],
    [
      "Accuracy",
      fmtPct(mA.accuracy, 1),
      fmtPct(mB.accuracy, 1),
      signed(numberDelta(mA.accuracy, mB.accuracy), 1),
    ],
    [
      "Top-move match",
      fmtPct(mA.top_match, 1),
      fmtPct(mB.top_match, 1),
      signed(numberDelta(mA.top_match, mB.top_match), 1),
    ],
    [
      "Fast-move accuracy",
      fmtPct(mA.fast_accuracy, 1),
      fmtPct(mB.fast_accuracy, 1),
      signed(numberDelta(mA.fast_accuracy, mB.fast_accuracy), 1),
    ],
    [
      "Performance",
      fmtInt(mA.performance),
      fmtInt(mB.performance),
      signed(numberDelta(mA.performance, mB.performance), 0),
    ],
    [
      "Avg. rating",
      fmtInt(mA.avg_rating),
      fmtInt(mB.avg_rating),
      signed(numberDelta(mA.avg_rating, mB.avg_rating), 0),
    ],
  ];

  const compA = new Map((first.summary.components || []).map((c) => [c.key, c]));
  const compB = new Map((second.summary.components || []).map((c) => [c.key, c]));
  const keys = Array.from(new Set([...compA.keys(), ...compB.keys()]));

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="xs" onClick={onBack}>
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to archive
      </Button>

      <div>
        <h4 className="font-heading text-lg font-semibold tracking-[-0.025em]">Report comparison</h4>
        <p className="text-xs text-muted-foreground">
          Deltas are second report minus first report. Positive deltas are not automatically worse
          — read them alongside verdict and sample size.
        </p>
      </div>

      <Table className="min-w-[540px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Metric</TableHead>
            <TableHead className="text-right">{reportLabel(first)}</TableHead>
            <TableHead className="text-right">{reportLabel(second)}</TableHead>
            <TableHead className="text-right">Δ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([label, a, b, delta]) => (
            <TableRow key={label}>
              <TableCell className="text-xs text-muted-foreground">{label}</TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums">{a}</TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums">{b}</TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                {delta}
              </TableCell>
            </TableRow>
          ))}
          {keys.length > 0 && (
            <>
              <TableRow className="hover:bg-transparent bg-[var(--well)]">
                <TableCell colSpan={4} className="text-xs font-semibold text-primary pt-4">
                  Component z-scores
                </TableCell>
              </TableRow>
              {keys.map((key) => {
                const a = compA.get(key);
                const b = compB.get(key);
                return (
                  <TableRow key={key}>
                    <TableCell className="text-xs text-muted-foreground">
                      {a?.label || b?.label || key}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {a ? signed(a.z, 2) : "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {b ? signed(b.z, 2) : "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {a && b ? signed(b.z - a.z, 2) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
