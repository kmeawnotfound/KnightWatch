import { useEffect, useMemo, useRef, useState } from "react";

import type { GameMetrics } from "@/lib/types";
import { fmtPct, fmtTime } from "@/ui/format";
import { gameMoves, moveNumber, tensionOf, type MoveView } from "@/ui/view-types";

const FAST_SECONDS = 3;
const HARD_TENSION = 0.6;
const LOG_MAX = 300;

interface TimingPoint {
  tension: number;
  time: number;
  move: MoveView;
  game: GameMetrics;
}

function timeNorm(seconds: number): number {
  const value = Math.max(0, Math.min(LOG_MAX, seconds));
  return Math.log10(1 + value) / Math.log10(1 + LOG_MAX);
}

function judgmentColor(move: MoveView): string {
  if (move.judgment === "blunder") return "var(--signal-alert)";
  if (move.judgment === "mistake") return "var(--signal-orange)";
  if (move.judgment === "inaccuracy") return "var(--signal-caution)";
  if (move.is_best) return "var(--signal-teal)";
  return "var(--muted-foreground)";
}

function mean(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

interface TimingAnalysisProps {
  games: GameMetrics[];
  onSelectMove: (game: GameMetrics, ply: number) => void;
}

export function TimingAnalysis({ games, onSelectMove }: TimingAnalysisProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 720, height: 300 });
  const [hovered, setHovered] = useState<{
    point: TimingPoint;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const update = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 120) {
        setSize({ width: Math.max(460, Math.round(rect.width)), height: 300 });
      }
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const points = useMemo<TimingPoint[]>(() => {
    const list: TimingPoint[] = [];
    for (const game of games) {
      if (game.detail_available === false) continue;
      for (const move of gameMoves(game)) {
        if (move.color !== game.color) continue;
        if (move.think_time === null || move.think_time === undefined) continue;
        if (move.eval_cp === null || move.eval_cp === undefined) continue;
        list.push({ game, move, tension: tensionOf(move), time: move.think_time });
      }
    }
    return list;
  }, [games]);

  const stats = useMemo(() => {
    const hard = points.filter((p) => p.tension >= HARD_TENSION);
    const easy = points.filter((p) => p.tension < HARD_TENSION);
    const hardMean = mean(hard.map((p) => p.time));
    const easyMean = mean(easy.map((p) => p.time));
    const hardFast = hard.filter((p) => p.time <= FAST_SECONDS);
    const hardStrongFast = hardFast.filter(
      (p) => p.move.is_best === true || (p.move.accuracy ?? 0) >= 90,
    );
    const fastShare = hard.length ? hardStrongFast.length / hard.length : null;
    return [
      { label: "Timed moves", value: String(points.length), sub: `${hard.length} in tense positions` },
      {
        label: "Avg. time (tense)",
        value: hardMean === null ? "—" : fmtTime(hardMean),
        sub: "positions near equality",
      },
      {
        label: "Avg. time (clear)",
        value: easyMean === null ? "—" : fmtTime(easyMean),
        sub: "positions already decided",
      },
      {
        label: "Fast & strong",
        value: fastShare === null ? "—" : fmtPct(fastShare * 100, 0),
        sub: `≤${FAST_SECONDS}s in tense positions`,
      },
    ];
  }, [points]);

  const instantMoves = useMemo(
    () =>
      points
        .filter(
          (p) =>
            p.tension >= HARD_TENSION &&
            p.time <= FAST_SECONDS &&
            (p.move.is_best === true || (p.move.accuracy ?? 0) >= 90),
        )
        .sort((a, b) => b.tension - a.tension || a.time - b.time)
        .slice(0, 6),
    [points],
  );

  const left = 44;
  const right = 18;
  const top = 16;
  const bottom = 36;
  const plotW = size.width - left - right;
  const plotH = size.height - top - bottom;
  const fastY = top + plotH * (1 - timeNorm(3));

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between mb-5">
        <h3 className="font-heading text-lg font-semibold tracking-[-0.025em]">Think time vs position tension</h3>
        <p className="text-xs text-muted-foreground">
          Balanced positions demand deeper calculation. Fast, accurate moves in tense positions
          appear bottom-right.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <div ref={wrapRef} className="lg:col-span-7 relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${size.width} ${size.height}`}
            className="block w-full min-w-[460px] h-[300px]"
            role="img"
            aria-label="Think time versus position tension scatter plot"
          >
            {!points.length ? (
              <text
                x={size.width / 2}
                y={size.height / 2}
                textAnchor="middle"
                className="fill-muted-foreground font-mono text-xs"
              >
                No clock data in these games
              </text>
            ) : (
              <>
                {[0, 1, 5, 30, 300].map((seconds) => {
                  const y = top + plotH * (1 - timeNorm(seconds));
                  return (
                    <g key={seconds}>
                      <line
                        x1={left}
                        x2={size.width - right}
                        y1={y}
                        y2={y}
                        stroke="var(--chart-grid)"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={left - 8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-muted-foreground font-mono text-[10.5px]"
                      >
                        {seconds === 0 ? "0s" : seconds < 60 ? `${seconds}s` : `${seconds / 60}m`}
                      </text>
                    </g>
                  );
                })}

                {[0, 0.5, 1].map((val) => {
                  const x = left + plotW * val;
                  return (
                    <g key={val}>
                      <line
                        x1={x}
                        x2={x}
                        y1={top}
                        y2={size.height - bottom}
                        stroke="var(--chart-grid)"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={x}
                        y={size.height - 10}
                        textAnchor={val === 0 ? "start" : val === 1 ? "end" : "middle"}
                        className="fill-muted-foreground font-mono text-[10.5px]"
                      >
                        {val === 0 ? "Decisive" : val === 1 ? "Balanced" : "Tense"}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={left}
                  x2={size.width - right}
                  y1={fastY}
                  y2={fastY}
                  stroke="var(--signal-teal)"
                  strokeDasharray="5 5"
                  opacity={0.55}
                />
                <text
                  x={size.width - right}
                  y={fastY - 5}
                  textAnchor="end"
                  className="fill-[var(--signal-teal)] font-mono text-[10.5px]"
                >
                  3s fast threshold
                </text>

                {points.map((point, idx) => {
                  const x = left + plotW * Math.max(0, Math.min(1, point.tension));
                  const y = top + plotH * (1 - timeNorm(point.time));
                  return (
                    <circle
                      key={`${point.game.game_id}-${point.move.ply}-${idx}`}
                      cx={x}
                      cy={y}
                      r={point.move.is_best ? 3.8 : 2.8}
                      fill={judgmentColor(point.move)}
                      opacity={0.85}
                      className="cursor-pointer"
                      onMouseEnter={() => setHovered({ point, x, y })}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => onSelectMove(point.game, point.move.ply)}
                    />
                  );
                })}
              </>
            )}
          </svg>

          {hovered && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
              style={{
                left: `${Math.min(Math.max(hovered.x, 90), size.width - 90)}px`,
                top: `${Math.max(hovered.y - 10, 56)}px`,
              }}
            >
              <div className="font-mono font-semibold">
                {moveNumber(hovered.point.move)}
                {hovered.point.move.color === "white" ? "." : "..."} {hovered.point.move.san}
                {hovered.point.move.is_best ? " · Engine best" : ""}
              </div>
              <div className="font-mono text-[11px] tabular-nums text-muted-foreground">
                vs {hovered.point.game.opponent || "?"} · {hovered.point.time.toFixed(1)}s · tension{" "}
                {Math.round(hovered.point.tension * 100)}%
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          {!points.length ? (
            <div className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
              These games have no clock data.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-[var(--well)]">
                {stats.map((s, idx) => (
                  <div
                    key={s.label}
                    className={`p-3 border-[var(--border-soft)] ${
                      idx % 2 === 0 ? "border-r" : ""
                    } ${idx < 2 ? "border-b" : ""}`}
                  >
                    <span className="block text-[11px] font-medium text-muted-foreground truncate">
                      {s.label}
                    </span>
                    <strong className="mt-0.5 block font-mono text-base font-semibold tabular-nums">
                      {s.value}
                    </strong>
                    <span className="block text-[11px] text-muted-foreground truncate">
                      {s.sub}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-muted-foreground mb-2">
                  Instant strong moves
                </h4>
                {!instantMoves.length ? (
                  <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--well)] py-5 text-center text-xs text-muted-foreground">
                    No fast, strong moves in tense positions were found.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-[var(--border-soft)] bg-[var(--well)] divide-y divide-[var(--border-soft)]">
                    {instantMoves.map(({ game, move, time, tension }, idx) => (
                      <button
                        key={`${game.game_id}-${move.ply}-${idx}`}
                        type="button"
                        onClick={() => onSelectMove(game, move.ply)}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-primary/[0.06] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <strong className="font-mono font-semibold text-foreground">
                              {moveNumber(move)}
                              {move.color === "white" ? "." : "..."} {move.san}
                            </strong>
                            {move.is_best && (
                              <span className="font-mono text-[11px] text-[var(--signal-teal)]">
                                · Engine best
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            vs {game.opponent || "?"} · {game.date || "?"}
                          </div>
                        </div>
                        <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground shrink-0">
                          {fmtTime(time)} · {Math.round(tension * 100)}%
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
