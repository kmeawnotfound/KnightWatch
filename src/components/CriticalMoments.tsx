import { criticalErrors, criticalFinds, type CriticalMoment } from "@/lib/highlights";
import type { GameMetrics, Report } from "@/lib/types";
import { fmtNumber, fmtTime } from "@/ui/format";

interface CriticalMomentsProps {
  report: Report;
  onSelectMove: (game: GameMetrics, ply: number) => void;
}

function MomentList({
  title,
  items,
  kind,
  onSelectMove,
}: {
  title: string;
  items: CriticalMoment[];
  kind: "error" | "find";
  onSelectMove: (game: GameMetrics, ply: number) => void;
}) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-muted-foreground mb-2.5">{title}</h4>
      {!items.length ? (
        <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--well)] py-6 text-center text-xs text-muted-foreground">
          {kind === "error"
            ? "No costly decisions in the analysed games."
            : "No engine-best moves were recorded for this report."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[var(--border-soft)] bg-[var(--well)] divide-y divide-[var(--border-soft)]">
          {items.map(({ game, move }, idx) => {
            const number = move.move_no || Math.ceil(move.ply / 2);
            const stat =
              kind === "error"
                ? `−${fmtNumber(move.loss_cp ?? 0, 0)} cp${
                    move.best_san && move.best_san !== move.san ? ` · best ${move.best_san}` : ""
                  }`
                : move.think_time !== null && move.think_time !== undefined
                  ? fmtTime(move.think_time)
                  : "no clock";

            return (
              <button
                key={`${game.game_id}-${move.ply}-${idx}`}
                type="button"
                onClick={() => onSelectMove(game, move.ply)}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-primary/[0.06] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <strong className="font-mono font-semibold text-foreground">
                      {number}
                      {move.color === "white" ? "." : "..."} {move.san}
                    </strong>
                    {move.is_best && kind === "find" && (
                      <span className="font-mono text-[11px] text-[var(--signal-teal)]">
                        · Engine best
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    vs {game.opponent || "?"} · {game.date || "?"}
                  </div>
                </div>
                <span
                  className={`font-mono text-[11.5px] tabular-nums shrink-0 ${
                    kind === "error" ? "text-[var(--signal-alert)]" : "text-muted-foreground"
                  }`}
                >
                  {stat}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CriticalMoments({ report, onSelectMove }: CriticalMomentsProps) {
  const errors = criticalErrors(report, 8);
  const finds = criticalFinds(report, 8);

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between mb-4">
        <h3 className="font-heading text-lg font-semibold tracking-[-0.025em]">Critical moments</h3>
        <p className="text-xs text-muted-foreground">
          Decisions that shaped the games and fast engine matches. Click any row to open the board.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <MomentList
          title="Costly decisions"
          items={errors}
          kind="error"
          onSelectMove={onSelectMove}
        />
        <MomentList
          title="Fast engine matches"
          items={finds}
          kind="find"
          onSelectMove={onSelectMove}
        />
      </div>
    </section>
  );
}
