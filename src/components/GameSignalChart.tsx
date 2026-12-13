import { useEffect, useMemo, useRef, useState } from "react";

import type { GameMetrics } from "@/lib/types";
import { fmtNumber, fmtPct, scoreColor, titleCase } from "@/ui/format";

interface GameSignalChartProps {
  games: GameMetrics[];
  onSelectGame: (game: GameMetrics) => void;
}

export function GameSignalChart({ games, onSelectGame }: GameSignalChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 900, height: 240 });
  const [hovered, setHovered] = useState<{
    game: GameMetrics;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const update = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 120) {
        setSize({ width: Math.max(600, Math.round(rect.width)), height: 240 });
      }
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const ordered = useMemo(
    () => [...games].sort((a, b) => (a.created_at || 0) - (b.created_at || 0)),
    [games],
  );

  const left = 40;
  const right = 14;
  const top = 16;
  const bottom = 32;
  const plotW = size.width - left - right;
  const plotH = size.height - top - bottom;
  const slot = ordered.length ? plotW / ordered.length : plotW;
  const barW = Math.max(4, Math.min(24, slot * 0.68));

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between mb-4">
        <h3 className="font-heading text-lg font-semibold tracking-[-0.025em]">Game-by-game signal</h3>
        <p className="text-xs text-muted-foreground">
          Each bar shows an individual game&apos;s composite signal (0–100). Click any bar to
          inspect that game.
        </p>
      </div>

      <div ref={containerRef} className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="block w-full min-w-[560px] h-[240px]"
          role="img"
          aria-label="Composite signal score by game"
        >
          {[0, 25, 50, 75, 100].map((val) => {
            const y = top + plotH * (1 - val / 100);
            return (
              <g key={val}>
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
                  {val}
                </text>
              </g>
            );
          })}

          {!ordered.length ? (
            <text
              x={size.width / 2}
              y={size.height / 2}
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-xs"
            >
              No games in report
            </text>
          ) : (
            <>
              {ordered.map((game, idx) => {
                const score = Number(game.suspicion) || 0;
                const x = left + slot * idx + (slot - barW) / 2;
                const y = top + plotH * (1 - score / 100);
                const h = Math.max(3, top + plotH - y);
                const isHover = hovered?.game.game_id === game.game_id;
                return (
                  <rect
                    key={`${game.game_id}-${idx}`}
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={Math.min(3, barW / 2)}
                    fill={scoreColor(score)}
                    opacity={isHover ? 1 : 0.86}
                    className="cursor-pointer transition-opacity duration-150"
                    onMouseEnter={() => setHovered({ game, x: x + barW / 2, y })}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectGame(game)}
                  />
                );
              })}

              <text
                x={left}
                y={size.height - 8}
                className="fill-muted-foreground font-mono text-[10.5px]"
              >
                {ordered[0]?.date || ""}
              </text>
              <text
                x={size.width - right}
                y={size.height - 8}
                textAnchor="end"
                className="fill-muted-foreground font-mono text-[10.5px]"
              >
                {ordered[ordered.length - 1]?.date || ""}
              </text>
            </>
          )}
        </svg>

        {hovered && (
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
            style={{
              left: `${Math.min(Math.max(hovered.x, 90), size.width - 90)}px`,
              top: `${Math.max(hovered.y - 8, 56)}px`,
            }}
          >
            <div className="font-semibold">
              {titleCase(hovered.game.color)} vs {hovered.game.opponent || "?"}
            </div>
            <div className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
              {hovered.game.date || "?"} · {titleCase(hovered.game.result)} · ACPL{" "}
              {hovered.game.acpl === null || hovered.game.acpl === undefined
                ? "—"
                : fmtNumber(hovered.game.acpl, 1)}{" "}
              · Acc {fmtPct(hovered.game.accuracy, 1)}
            </div>
            <div
              className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums"
              style={{ color: scoreColor(Number(hovered.game.suspicion) || 0) }}
            >
              Signal {hovered.game.suspicion ?? 0}/100 (click to inspect)
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
