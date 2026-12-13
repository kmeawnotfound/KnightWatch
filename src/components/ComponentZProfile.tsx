import type { Report } from "@/lib/types";
import { fmtNumber } from "@/ui/format";

interface ComponentZProfileProps {
  summary: Report["summary"];
}

const MIN_Z = -2.5;
const MAX_Z = 4.5;
const SPAN = MAX_Z - MIN_Z;
const ZERO_PCT = ((0 - MIN_Z) / SPAN) * 100;

const SEVERITY_LABEL: Record<string, string> = {
  high: "High signal",
  medium: "Moderate signal",
  low: "Elevated",
  info: "Note",
};

export function ComponentZProfile({ summary }: ComponentZProfileProps) {
  const components = summary.components || [];
  const reasons = summary.reasons?.length
    ? summary.reasons
    : [
        {
          severity: "info" as const,
          title: "No strong statistical outliers",
          detail: "The screen did not find any large anomaly in the selected metrics.",
        },
      ];

  const strongest = components
    .slice(0, 3)
    .map((c) => `${c.label} (${c.z > 0 ? "+" : ""}${c.z}σ)`);

  return (
    <div className="space-y-4">
      {/* Component z-scores */}
      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between mb-5">
          <div>
            <h3 className="font-heading text-lg font-semibold tracking-[-0.025em]">Component z-score profile</h3>
            <p className="text-xs text-muted-foreground">
              Standard deviations from rating-expected human baseline across seven signals.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {components.length
              ? `Composite raw z: ${summary.raw_z >= 0 ? "+" : ""}${fmtNumber(summary.raw_z, 2)}`
              : "No component scores available"}
          </span>
        </div>

        {!components.length ? (
          <div className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
            Not enough analysed moves to compute component deviations.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
            {components.map((comp) => {
              const zVal = Number(comp.z) || 0;
              const clamped = Math.max(MIN_Z, Math.min(MAX_Z, zVal));
              const fillPct = ((clamped - MIN_Z) / SPAN) * 100;
              const isPositive = clamped >= 0;
              const left = isPositive ? ZERO_PCT : fillPct;
              const width = Math.max(1.2, Math.abs(fillPct - ZERO_PCT));

              const barColor = !isPositive
                ? "var(--signal-teal)"
                : zVal >= 2
                  ? "var(--signal-alert)"
                  : zVal >= 1
                    ? "var(--signal-caution)"
                    : "var(--primary)";

              const textColor =
                zVal >= 2
                  ? "text-[var(--signal-alert)]"
                  : zVal >= 1
                    ? "text-[var(--signal-caution)]"
                    : zVal <= -0.5
                      ? "text-[var(--signal-clean)]"
                      : "text-muted-foreground";

              return (
                <div key={comp.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">{comp.label}</span>
                    <span className={`font-mono text-xs tabular-nums ${textColor}`}>
                      {zVal >= 0 ? "+" : ""}
                      {zVal.toFixed(2)}σ · w {comp.weight}
                    </span>
                  </div>
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--well)]">
                    <div
                      className="absolute inset-y-0 w-px bg-[var(--chart-zero)] z-10"
                      style={{ left: `${ZERO_PCT.toFixed(2)}%` }}
                    />
                    <div
                      className="absolute inset-y-0 rounded-full"
                      style={{
                        left: `${left.toFixed(2)}%`,
                        width: `${width.toFixed(2)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                  {comp.detail && (
                    <p className="text-xs text-muted-foreground">{comp.detail}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Signal drivers & analytical notes */}
      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between mb-4">
          <h3 className="font-heading text-lg font-semibold tracking-[-0.025em]">Signal drivers</h3>
          <span className="font-mono text-xs text-muted-foreground">
            {strongest.length
              ? `Largest deviations: ${strongest.join(" · ")}`
              : "Not enough data for component scores"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {reasons.map((reason, idx) => {
            const sev = reason.severity || "info";
            const borderTone =
              sev === "high"
                ? "border-[var(--signal-alert)]/40 bg-[var(--signal-alert)]/[0.04]"
                : sev === "medium"
                  ? "border-[var(--signal-caution)]/40 bg-[var(--signal-caution)]/[0.04]"
                  : sev === "low"
                    ? "border-[var(--signal-teal)]/35"
                    : "border-border";

            const sevText =
              sev === "high"
                ? "text-[var(--signal-alert)]"
                : sev === "medium"
                  ? "text-[var(--signal-caution)]"
                  : sev === "low"
                    ? "text-[var(--signal-teal)]"
                    : "text-muted-foreground";

            return (
              <div
                key={`${reason.title}-${idx}`}
                className={`rounded-lg border p-4 space-y-1.5 bg-[var(--well)] ${borderTone}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-foreground">{reason.title}</span>
                  <span className={`font-mono text-[11px] font-semibold whitespace-nowrap ${sevText}`}>
                    {SEVERITY_LABEL[sev] || "Note"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{reason.detail}</p>
              </div>
            );
          })}
        </div>

        {summary.notes?.length > 0 && (
          <ul className="mt-4 pt-3.5 border-t border-[var(--border-soft)] space-y-1.5">
            {summary.notes.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <span className="text-primary font-bold" aria-hidden="true">
                  ·
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
