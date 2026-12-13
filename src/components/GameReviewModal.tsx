import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  FlipVertical2,
  RotateCcw,
  Undo2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { GameMetrics } from "@/lib/types";
import { fmtInt, fmtNumber, fmtPawns, fmtPct, fmtTime, titleCase } from "@/ui/format";
import { gameMoves, moveNumber, type MoveView } from "@/ui/view-types";
import { ChessBoard, type ChessBoardHandle, type VariationStatus } from "./ChessBoard";
import { EvalTraceChart } from "./EvalTraceChart";

interface GameReviewModalProps {
  game: GameMetrics | null;
  initialPly?: number;
  onClose: () => void;
}

export function GameReviewModal({ game, initialPly, onClose }: GameReviewModalProps) {
  const moves = useMemo(() => gameMoves(game), [game]);
  const [boardIndex, setBoardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [variation, setVariation] = useState<VariationStatus>({
    active: false,
    history: [],
    check: false,
    gameOver: false,
  });

  const boardRef = useRef<ChessBoardHandle>(null);
  const movesWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!game) return;
    if (typeof initialPly === "number") {
      const idx = moves.findIndex((m) => m.ply === initialPly);
      setBoardIndex(idx >= 0 ? idx + 1 : moves.length);
    } else {
      setBoardIndex(moves.length);
    }
    setFlipped(game.color === "black");
  }, [game, initialPly, moves]);

  const stepTo = useCallback(
    (next: number) => {
      setBoardIndex(Math.max(0, Math.min(next, moves.length)));
    },
    [moves.length],
  );

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!game) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepTo(boardIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepTo(boardIndex + 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        stepTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        stepTo(moves.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [game, boardIndex, moves.length, stepTo]);

  // Keep active move visible inside moves scroll container only
  useEffect(() => {
    const wrap = movesWrapRef.current;
    if (!wrap || variation.active) return;
    const activeCell = wrap.querySelector<HTMLElement>(`[data-move-idx="${boardIndex - 1}"]`);
    if (!activeCell) return;
    const wrapRect = wrap.getBoundingClientRect();
    const cellRect = activeCell.getBoundingClientRect();
    if (!wrapRect.height) return;
    const pad = 10;
    if (cellRect.top < wrapRect.top + pad) {
      wrap.scrollTop -= wrapRect.top + pad - cellRect.top;
    } else if (cellRect.bottom > wrapRect.bottom - pad) {
      wrap.scrollTop += cellRect.bottom - (wrapRect.bottom - pad);
    }
  }, [boardIndex, variation.active]);

  const movePairs = useMemo(() => {
    const map = new Map<number, { white?: { move: MoveView; idx: number }; black?: { move: MoveView; idx: number } }>();
    moves.forEach((move, idx) => {
      const no = moveNumber(move);
      if (!map.has(no)) map.set(no, {});
      map.get(no)![move.color] = { move, idx };
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [moves]);

  if (!game) return null;

  const currentMove = boardIndex > 0 ? moves[boardIndex - 1] : null;
  const infoHeading = variation.active
    ? `Variation · ${variation.history[variation.history.length - 1] || ""}`
    : currentMove
      ? `${moveNumber(currentMove)}${currentMove.color === "white" ? "." : "..."} ${currentMove.san}`
      : "Start position";

  const infoDetails: string[] = [];
  if (variation.active) {
    infoDetails.push(`${variation.history.length} free move${variation.history.length === 1 ? "" : "s"}`);
    if (variation.check) infoDetails.push("check");
    if (variation.gameOver) infoDetails.push("game over");
  } else if (currentMove) {
    if (currentMove.eval_cp !== null && currentMove.eval_cp !== undefined) {
      infoDetails.push(`eval ${fmtPawns(currentMove.eval_cp)}`);
    }
    if (currentMove.think_time !== null && currentMove.think_time !== undefined) {
      infoDetails.push(fmtTime(currentMove.think_time));
    }
    if (currentMove.judgment) infoDetails.push(currentMove.judgment);
    if (currentMove.best_san && currentMove.best_san !== currentMove.san) {
      infoDetails.push(`best ${currentMove.best_san}`);
    }
  }

  const metricStrip = [
    { label: "Signal", value: `${game.suspicion ?? "—"}/100` },
    { label: "ACPL", value: game.acpl === null || game.acpl === undefined ? "—" : fmtNumber(game.acpl, 1) },
    { label: "Accuracy", value: fmtPct(game.accuracy, 1) },
    {
      label: "Top match",
      value:
        game.top_match === null || game.top_match === undefined
          ? "—"
          : fmtPct(game.top_match * 100, 1),
    },
    {
      label: "Fast acc.",
      value:
        game.fast_accuracy === null || game.fast_accuracy === undefined
          ? "—"
          : fmtPct(game.fast_accuracy, 1),
    },
    { label: "Blunders", value: fmtInt(game.blunders) },
  ];

  return (
    <Dialog open={Boolean(game)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-6xl">
        <DialogHeader className="pr-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold tracking-wider uppercase text-primary">
                Game review · signal {game.suspicion ?? "—"}/100
              </span>
              <DialogTitle className="mt-0.5 truncate">
                {game.white || "White"} vs {game.black || "Black"}
              </DialogTitle>
              <DialogDescription className="font-mono tabular-nums mt-0.5">
                {game.date || "unknown date"} · {titleCase(game.speed)} · {game.time_control || ""}
                {game.opening ? ` · ${game.opening}` : ""}
              </DialogDescription>
            </div>
            {game.url && (
              <Button variant="outline" size="xs" asChild className="shrink-0">
                <a href={game.url} target="_blank" rel="noreferrer">
                  Open game
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* 6-metric strip */}
          <div className="grid grid-cols-3 sm:grid-cols-6 overflow-hidden rounded-lg border border-border bg-[var(--well)]">
            {metricStrip.map((m, idx) => (
              <div
                key={m.label}
                className={`px-3 py-2.5 border-[var(--border-soft)] ${
                  idx < 5 ? "border-r" : ""
                } ${idx < 3 ? "border-b sm:border-b-0" : ""}`}
              >
                <span className="block text-[11px] text-muted-foreground">{m.label}</span>
                <strong className="mt-0.5 block font-mono text-sm font-semibold tabular-nums">
                  {m.value}
                </strong>
              </div>
            ))}
          </div>

          {/* Board + Side Controls */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 max-w-[440px] w-full mx-auto lg:mx-0">
              <ChessBoard
                ref={boardRef}
                game={game}
                boardIndex={boardIndex}
                flipped={flipped}
                onAdvanceGame={() => stepTo(boardIndex + 1)}
                onVariationChange={setVariation}
              />
            </div>

            <div className="lg:col-span-7 space-y-3.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => stepTo(0)}
                  aria-label="First move"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => stepTo(boardIndex - 1)}
                  aria-label="Previous move"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => stepTo(boardIndex + 1)}
                  aria-label="Next move"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => stepTo(moves.length)}
                  aria-label="Last move"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="xs" onClick={() => setFlipped((f) => !f)}>
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  Flip
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={!variation.active}
                  onClick={() => boardRef.current?.undo()}
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={!variation.active}
                  onClick={() => boardRef.current?.reset()}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>

              <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--well)] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-base font-bold">{infoHeading}</span>
                  {variation.active && (
                    <span className="font-mono text-[11px] font-semibold text-[var(--signal-teal)]">
                      Exploring variation
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground min-h-[18px]">
                  {infoDetails.join(" · ") || "Drag a piece or tap squares to test lines"}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-1 w-4 rounded bg-[#D2FF00]" />
                  Played move
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-1 w-4 rounded bg-[#7DF9FF]" />
                  Engine choice
                </span>
                <span>· Use ← → keys to step through moves</span>
              </div>

              <EvalTraceChart
                game={game}
                boardIndex={boardIndex}
                onSelectPlyIndex={(idx) => stepTo(idx)}
              />
            </div>
          </div>

          {/* Move list legend & 2-col table */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--signal-caution)]" />
                Inaccuracy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--signal-orange)]" />
                Mistake
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--signal-alert)]" />
                Blunder
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--signal-teal)]" />
                Fast &amp; accurate
              </span>
            </div>

            <div
              ref={movesWrapRef}
              className="max-h-72 overflow-y-auto rounded-lg border border-[var(--border-soft)] bg-[var(--well)]"
            >
              {!moves.length ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  {game.detail_available === false
                    ? "Move detail is only kept for the top games in very large scans."
                    : "No move data available for this game."}
                </div>
              ) : (
                <div>
                  <div className="sticky top-0 z-10 grid grid-cols-[44px_1fr_1fr] border-b border-border bg-card text-[11px] font-semibold text-muted-foreground">
                    <span className="px-2.5 py-2 text-center">#</span>
                    <span className="border-l border-[var(--border-soft)] px-3 py-2">White</span>
                    <span className="border-l border-[var(--border-soft)] px-3 py-2">Black</span>
                  </div>

                  {movePairs.map(([no, pair]) => (
                    <div
                      key={no}
                      className="grid grid-cols-[44px_1fr_1fr] border-b border-[var(--border-soft)] last:border-b-0"
                    >
                      <div className="flex items-center justify-center font-mono text-[11px] tabular-nums text-muted-foreground">
                        {no}.
                      </div>
                      {(["white", "black"] as const).map((side) => {
                        const slot = pair[side];
                        if (!slot) {
                          return (
                            <div
                              key={side}
                              className="border-l border-[var(--border-soft)] px-3 py-2"
                            />
                          );
                        }
                        const { move, idx } = slot;
                        const isActive = !variation.active && boardIndex - 1 === idx;
                        const fastThreshold = game.fast_threshold || 3;
                        const isFastAccurate =
                          move.think_time !== null &&
                          move.think_time !== undefined &&
                          move.think_time <= fastThreshold &&
                          move.accuracy !== null &&
                          move.accuracy !== undefined &&
                          move.accuracy >= 90;

                        return (
                          <button
                            key={side}
                            type="button"
                            data-move-idx={idx}
                            onClick={() => stepTo(idx + 1)}
                            className={`flex flex-wrap items-center gap-2 border-l border-[var(--border-soft)] px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                              isActive
                                ? "bg-primary/15 ring-1 ring-inset ring-primary/50"
                                : isFastAccurate
                                  ? "bg-[var(--signal-teal)]/[0.06] hover:bg-[var(--signal-teal)]/[0.12]"
                                  : "hover:bg-accent/50"
                            }`}
                          >
                            <span className="font-mono font-bold text-foreground">{move.san}</span>
                            {(move.eval_cp !== null || move.think_time !== null) && (
                              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                {[
                                  move.eval_cp !== null && move.eval_cp !== undefined
                                    ? fmtPawns(move.eval_cp)
                                    : null,
                                  move.think_time !== null && move.think_time !== undefined
                                    ? fmtTime(move.think_time)
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                            {move.judgment && (
                              <span
                                className={`font-semibold text-[10.5px] ${
                                  move.judgment === "blunder"
                                    ? "text-[var(--signal-alert)]"
                                    : move.judgment === "mistake"
                                      ? "text-[var(--signal-orange)]"
                                      : "text-[var(--signal-caution)]"
                                }`}
                              >
                                {move.judgment}
                              </span>
                            )}
                            {move.best_san && move.best_san !== move.san && move.judgment && (
                              <span className="font-mono text-[11px] text-[var(--signal-teal)]">
                                best {move.best_san}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
