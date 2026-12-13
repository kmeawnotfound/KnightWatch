import { useEffect, useMemo, useRef, useState } from "react";

import type { GameMetrics } from "@/lib/types";
import { fmtPawns } from "@/ui/format";
import { gameMoves, moveNumber } from "@/ui/view-types";

interface EvalTraceChartProps {
  game: GameMetrics;
  boardIndex: number;
  onSelectPlyIndex: (boardIndex: number) => void;
}

export function EvalTraceChart({ game, boardIndex, onSelectPlyIndex }: EvalTraceChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const update = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 80) setWidth(Math.round(rect.width));
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const height = 160;
  const left = 32;
  const right = 12;
  const top = 12;
  const bottom = 18;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const center = top + plotH / 2;
  const scale = plotH / 2 / 6;

  const allMoves = useMemo(() => gameMoves(game), [game]);
  const evalMoves = useMemo(
    () =>
      allMoves
        .map((move, idx) => ({ move, boardIdx: idx + 1 }))
        .filter((item) => item.move.eval_cp !== null && item.move.eval_cp !== undefined),
    [allMoves],
  );

  const points = useMemo(
    () =>
      evalMoves.map(({ move, boardIdx }, index) => {
        const x =
          left + (evalMoves.length === 1 ? plotW / 2 : (index / (evalMoves.length - 1)) * plotW);
        const pawns = Math.max(-6, Math.min(6, (Number(move.eval_cp) || 0) / 100));
        const y = center - pawns * scale;
        return { x, y, move, boardIdx };
      }),
    [evalMoves, left, plotW, center, scale],
  );

  const areaPath = useMemo(() => {
    if (!points.length) return "";
    let d = `M ${points[0].x} ${center} L ${points[0].x} ${points[0].y}`;
    for (const pt of points) d += ` L ${pt.x} ${pt.y}`;
    d += ` L ${points[points.length - 1].x} ${center} Z`;
    return d;
  }, [points, center]);

  const linePath = useMemo(() => {
    if (!points.length) return "";
    return points.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
  }, [points]);

  const activePoint = points.find((p) => p.boardIdx === boardIndex) ?? null;

  return (
    <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--well)] p-3 pb-2">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
        <span className="font-medium">Evaluation trace (click to jump)</span>
        <span className="font-mono">White + · Black −</span>
      </div>
      <div ref={wrapRef} className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full h-[160px] cursor-pointer"
          role="img"
          aria-label="Evaluation trace graph"
          onClick={(e) => {
            if (!points.length) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = ((e.clientX - rect.left) / rect.width) * width;
            let closest = points[0];
            let bestDist = Infinity;
            for (const pt of points) {
              const dist = Math.abs(pt.x - clickX);
              if (dist < bestDist) {
                bestDist = dist;
                closest = pt;
              }
            }
            onSelectPlyIndex(closest.boardIdx);
          }}
        >
          <defs>
            <linearGradient id="eval-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--signal-teal)" stopOpacity="0.32" />
              <stop offset="50%" stopColor="var(--signal-teal)" stopOpacity="0.03" />
              <stop offset="100%" stopColor="var(--signal-alert)" stopOpacity="0.32" />
            </linearGradient>
          </defs>

          <line
            x1={left}
            x2={width - right}
            y1={center}
            y2={center}
            stroke="var(--chart-zero)"
            strokeDasharray="4 4"
          />

          {["+6", "0", "−6"].map((label, idx) => (
            <text
              key={label}
              x={left - 7}
              y={idx === 0 ? top + 4 : idx === 1 ? center + 3 : height - bottom + 4}
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[10px]"
            >
              {label}
            </text>
          ))}

          {!points.length ? (
            <text
              x={width / 2}
              y={height / 2}
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-xs"
            >
              No engine evaluations for this game
            </text>
          ) : (
            <>
              <path d={areaPath} fill="url(#eval-area-grad)" />
              <path
                d={linePath}
                fill="none"
                stroke="var(--eval-stroke)"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />

              {activePoint && (
                <>
                  <line
                    x1={activePoint.x}
                    x2={activePoint.x}
                    y1={top}
                    y2={height - bottom}
                    stroke="var(--primary)"
                    strokeWidth="1.2"
                  />
                  <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill="var(--primary)" />
                </>
              )}

              {points.map(({ x, y, move, boardIdx }) => {
                if (!move.judgment) return null;
                const fill =
                  move.judgment === "blunder"
                    ? "var(--signal-alert)"
                    : move.judgment === "mistake"
                      ? "var(--signal-orange)"
                      : "var(--signal-caution)";
                return (
                  <circle
                    key={boardIdx}
                    cx={x}
                    cy={y}
                    r={move.judgment === "blunder" ? 3.5 : 2.6}
                    fill={fill}
                  >
                    <title>
                      {`${moveNumber(move)}${move.color === "white" ? "." : "..."} ${move.san} · eval ${fmtPawns(move.eval_cp)} · ${move.judgment}`}
                    </title>
                  </circle>
                );
              })}
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
