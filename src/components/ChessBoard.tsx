import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";

import type { GameMetrics } from "@/lib/types";
import { gameMoves, type MoveView } from "@/ui/view-types";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

function ChessPieceSvg({ type, color }: { type: PieceSymbol; color: "w" | "b" }) {
  const isWhite = color === "w";
  const fill = isWhite ? "#f8f6f0" : "#1a2029";
  const stroke = isWhite ? "#1e242d" : "#10141a";
  const detail = isWhite ? "#1e242d" : "#dce3ec";

  return (
    <svg viewBox="0 0 45 45" className="h-full w-full block drop-shadow-[0_2px_3px_rgba(0,0,0,0.34)]" aria-hidden="true">
      <g
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {type === "p" && (
          <>
            <path d="M 22.5,9 C 19.5,9 17.5,11.2 17.5,14 C 17.5,15.6 18.3,17 19.5,17.9 C 16.9,19.3 15.2,22 15.2,25.2 C 15.2,27.3 16.1,29.2 17.5,30.5 L 14,34 L 12,37 L 33,37 L 31,34 L 27.5,30.5 C 28.9,29.2 29.8,27.3 29.8,25.2 C 29.8,22 28.1,19.3 25.5,17.9 C 26.7,17 27.5,15.6 27.5,14 C 27.5,11.2 25.5,9 22.5,9 Z" />
            {!isWhite && <path d="M 14.5,34.5 L 30.5,34.5" fill="none" stroke={detail} strokeWidth="1" />}
          </>
        )}
        {type === "r" && (
          <>
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 Z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 Z" />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" />
            <path d="M 34,14 L 31,17 L 14,17 L 11,14" />
            <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" />
            <path d="M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" />
            {!isWhite && (
              <path
                d="M 14,17 L 31,17 M 14,29.5 L 31,29.5 M 12.5,32 L 32.5,32"
                fill="none"
                stroke={detail}
                strokeWidth="1"
              />
            )}
          </>
        )}
        {type === "n" && (
          <>
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="15" cy="15.5" r="0.9" fill={detail} stroke={detail} />
            {!isWhite && (
              <path
                d="M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,37 L 35.2,37.5"
                fill="none"
                stroke={detail}
                strokeWidth="1"
              />
            )}
          </>
        )}
        {type === "b" && (
          <>
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 Z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 Z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path
              d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18"
              fill="none"
              stroke={detail}
              strokeWidth="1.2"
            />
          </>
        )}
        {type === "q" && (
          <>
            <circle cx="6" cy="12" r="2.4" />
            <circle cx="14" cy="9" r="2.4" />
            <circle cx="22.5" cy="8" r="2.4" />
            <circle cx="31" cy="9" r="2.4" />
            <circle cx="39" cy="12" r="2.4" />
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 Z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 Z" />
            <path
              d="M 11.5,30 C 15,29 30,29 33.5,30 M 12,33.5 C 18,32.5 27,32.5 33,33.5"
              fill="none"
              stroke={detail}
              strokeWidth="1.1"
            />
          </>
        )}
        {type === "k" && (
          <>
            <path
              d="M 22.5,11.63 L 22.5,6 M 20,8 L 25,8"
              fill="none"
              stroke={isWhite ? "#1e242d" : "#dce3ec"}
              strokeWidth="1.6"
            />
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 Z" />
            <path
              d="M 11.5,30 C 17,27 27,27 32.5,30 M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5 M 11.5,37 C 17,34 27,34 32.5,37"
              fill="none"
              stroke={detail}
              strokeWidth="1.1"
            />
          </>
        )}
      </g>
    </svg>
  );
}

function replayMoves(moves: MoveView[], count: number): Chess {
  const chess = new Chess();
  const limit = Math.max(0, Math.min(count, moves.length));
  for (let i = 0; i < limit; i += 1) {
    const uci = moves[i].uci;
    if (!uci || uci.length < 4) break;
    try {
      chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.slice(4) || undefined,
      });
    } catch {
      break;
    }
  }
  return chess;
}

function squareCenter(square: string, flipped: boolean): [number, number] {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  let x = file + 0.5;
  let y = 7.5 - rank;
  if (flipped) {
    x = 8 - x;
    y = 8 - y;
  }
  return [x, y];
}

function ArrowShape({
  from,
  to,
  color,
  flipped,
}: {
  from: string;
  to: string;
  color: string;
  flipped: boolean;
}) {
  const [fx, fy] = squareCenter(from, flipped);
  const [tx, ty] = squareCenter(to, flipped);
  const dx = tx - fx;
  const dy = ty - fy;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return null;

  const ux = dx / len;
  const uy = dy / len;
  const startX = fx + ux * 0.28;
  const startY = fy + uy * 0.28;
  const tipX = tx - ux * 0.14;
  const tipY = ty - uy * 0.14;
  const baseX = tipX - ux * 0.34;
  const baseY = tipY - uy * 0.34;
  const px = -uy;
  const py = ux;
  const w = 0.25;

  return (
    <g opacity={0.9}>
      <line
        x1={startX}
        y1={startY}
        x2={baseX}
        y2={baseY}
        stroke={color}
        strokeWidth="0.16"
        strokeLinecap="round"
      />
      <polygon
        points={`${tipX},${tipY} ${baseX + px * w},${baseY + py * w} ${baseX - px * w},${baseY - py * w}`}
        fill={color}
      />
    </g>
  );
}

export interface VariationStatus {
  active: boolean;
  history: string[];
  check: boolean;
  gameOver: boolean;
}

export interface ChessBoardHandle {
  undo: () => void;
  reset: () => void;
}

interface ChessBoardProps {
  game: GameMetrics;
  boardIndex: number;
  flipped: boolean;
  onAdvanceGame: () => void;
  onVariationChange: (status: VariationStatus) => void;
}

interface VariationMove {
  san: string;
  from: Square;
  to: Square;
  uci: string;
}

interface DragState {
  from: Square;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
  wasSelected: boolean;
  drop: Square | null;
}

export const ChessBoard = forwardRef<ChessBoardHandle, ChessBoardProps>(
  function ChessBoard({ game, boardIndex, flipped, onAdvanceGame, onVariationChange }, ref) {
    const moves = useMemo(() => gameMoves(game), [game]);
    const [variation, setVariation] = useState<VariationMove[]>([]);
    const [selected, setSelected] = useState<Square | null>(null);
    const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
    const [drag, setDrag] = useState<DragState | null>(null);
    const boardRef = useRef<HTMLDivElement>(null);

    // Reset variation whenever game or boardIndex changes
    useEffect(() => {
      setVariation([]);
      setSelected(null);
      setPendingPromo(null);
      setDrag(null);
      const base = replayMoves(moves, boardIndex);
      onVariationChange({
        active: false,
        history: [],
        check: base.isCheck(),
        gameOver: base.isGameOver(),
      });
    }, [game, boardIndex, moves, onVariationChange]);

    const chess = useMemo(() => {
      const c = replayMoves(moves, boardIndex);
      for (const v of variation) {
        try {
          c.move({
            from: v.uci.slice(0, 2),
            to: v.uci.slice(2, 4),
            promotion: v.uci.slice(4) || undefined,
          });
        } catch {
          break;
        }
      }
      return c;
    }, [moves, boardIndex, variation]);

    const legalTargets = useMemo(() => {
      const map = new Map<string, { promotion: PieceSymbol | null; capture: boolean }>();
      if (!selected) return map;
      const legalMoves = chess.moves({ square: selected, verbose: true });
      for (const m of legalMoves) {
        const capture = Boolean(m.captured) || m.flags.includes("e");
        const existing = map.get(m.to);
        if (!existing) {
          map.set(m.to, { promotion: m.promotion ?? null, capture });
        } else if (m.promotion) {
          existing.promotion = m.promotion;
        }
      }
      return map;
    }, [chess, selected]);

    const syncVariationStatus = useCallback(
      (nextVar: VariationMove[], nextChess: Chess) => {
        onVariationChange({
          active: nextVar.length > 0,
          history: nextVar.map((v) => v.san),
          check: nextChess.isCheck(),
          gameOver: nextChess.isGameOver(),
        });
      },
      [onVariationChange],
    );

    useImperativeHandle(
      ref,
      () => ({
        undo: () => {
          if (!variation.length) return;
          const next = variation.slice(0, -1);
          setVariation(next);
          setSelected(null);
          setPendingPromo(null);
          const c = replayMoves(moves, boardIndex);
          for (const v of next) {
            c.move({ from: v.uci.slice(0, 2), to: v.uci.slice(2, 4), promotion: v.uci.slice(4) || undefined });
          }
          syncVariationStatus(next, c);
        },
        reset: () => {
          if (!variation.length) return;
          setVariation([]);
          setSelected(null);
          setPendingPromo(null);
          const c = replayMoves(moves, boardIndex);
          syncVariationStatus([], c);
        },
      }),
      [variation, moves, boardIndex, syncVariationStatus],
    );

    const applyMove = useCallback(
      (from: Square, to: Square, promotion?: PieceSymbol) => {
        const nextGameMove = moves[boardIndex];
        const uci = `${from}${to}${promotion ?? ""}`;
        const matched = !variation.length && Boolean(nextGameMove) && nextGameMove.uci === uci;

        const testChess = new Chess(chess.fen());
        let move: Move;
        try {
          move = testChess.move({ from, to, promotion });
        } catch {
          setSelected(null);
          return;
        }

        setSelected(null);
        setPendingPromo(null);

        if (matched) {
          onAdvanceGame();
          return;
        }

        const nextVar = [...variation, { san: move.san, from: move.from, to: move.to, uci }];
        setVariation(nextVar);
        syncVariationStatus(nextVar, testChess);
      },
      [moves, boardIndex, variation, chess, onAdvanceGame, syncVariationStatus],
    );

    const attemptMove = useCallback(
      (from: Square, to: Square, promotion?: PieceSymbol) => {
        const target = legalTargets.get(to);
        if (!target) {
          setSelected(null);
          return;
        }
        if (!promotion && target.promotion) {
          setPendingPromo({ from, to });
          return;
        }
        applyMove(from, to, promotion ?? target.promotion ?? undefined);
      },
      [legalTargets, applyMove],
    );

    const squareAtPoint = (x: number, y: number): Square | null => {
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-square]");
      const sq = el?.dataset.square;
      return sq ? (sq as Square) : null;
    };

    const lastMove = variation.length
      ? variation[variation.length - 1]
      : boardIndex > 0
        ? moves[boardIndex - 1]
        : null;

    const lastFrom = variation.length
      ? (lastMove as VariationMove).from
      : (lastMove as MoveView | null)?.uci?.slice(0, 2) || null;
    const lastTo = variation.length
      ? (lastMove as VariationMove).to
      : (lastMove as MoveView | null)?.uci?.slice(2, 4) || null;

    const bestArrow =
      !variation.length &&
      boardIndex > 0 &&
      moves[boardIndex - 1]?.best_uci &&
      moves[boardIndex - 1].best_uci!.length >= 4 &&
      moves[boardIndex - 1].best_uci !== moves[boardIndex - 1].uci
        ? {
            from: moves[boardIndex - 1].best_uci!.slice(0, 2),
            to: moves[boardIndex - 1].best_uci!.slice(2, 4),
          }
        : null;

    const checkSquare = useMemo(() => {
      if (!chess.isCheck()) return null;
      const turn = chess.turn();
      for (const row of chess.board()) {
        for (const cell of row) {
          if (cell && cell.type === "k" && cell.color === turn) return cell.square;
        }
      }
      return null;
    }, [chess]);

    const boardMatrix = chess.board();
    const rowOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const colOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

    return (
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-border bg-[var(--well)] select-none">
        <div
          ref={boardRef}
          className="grid h-full w-full grid-cols-8 grid-rows-8 touch-none"
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if (pendingPromo) {
              setPendingPromo(null);
              setSelected(null);
              return;
            }
            const cell = (e.target as HTMLElement).closest<HTMLElement>("[data-square]");
            const sq = cell?.dataset.square as Square | undefined;
            if (!sq) return;

            if (selected && legalTargets.has(sq)) {
              e.preventDefault();
              attemptMove(selected, sq);
              return;
            }

            const piece = chess.get(sq);
            if (piece && piece.color === chess.turn()) {
              const wasSelected = selected === sq;
              if (!wasSelected) setSelected(sq);
              setDrag({
                from: sq,
                startX: e.clientX,
                startY: e.clientY,
                dx: 0,
                dy: 0,
                moved: false,
                wasSelected,
                drop: null,
              });
              try {
                boardRef.current?.setPointerCapture(e.pointerId);
              } catch {
                /* ignore */
              }
              return;
            }
            if (selected) setSelected(null);
          }}
          onPointerMove={(e) => {
            if (!drag) return;
            const dx = e.clientX - drag.startX;
            const dy = e.clientY - drag.startY;
            const moved = drag.moved || Math.hypot(dx, dy) >= 5;
            if (!moved) return;
            e.preventDefault();
            const target = squareAtPoint(e.clientX, e.clientY);
            setDrag({ ...drag, dx, dy, moved: true, drop: target });
          }}
          onPointerUp={(e) => {
            if (!drag) return;
            const active = drag;
            const target = squareAtPoint(e.clientX, e.clientY) ?? active.drop;
            setDrag(null);
            if (active.moved) {
              if (target && target !== active.from) attemptMove(active.from, target);
              return;
            }
            if (active.wasSelected && (!target || target === active.from)) {
              setSelected(null);
            }
          }}
          onPointerCancel={() => setDrag(null)}
        >
          {rowOrder.map((r, displayRow) =>
            colOrder.map((c, displayCol) => {
              const piece = boardMatrix[r][c];
              const square = `${FILES[c]}${8 - r}` as Square;
              const isDarkSq = (r + c) % 2 === 1;
              const isFrom = square === lastFrom;
              const isTo = square === lastTo;
              const isSelected = selected === square;
              const isDrop = drag?.drop === square;
              const isCheck = checkSquare === square;
              const legal = legalTargets.get(square);
              const isDraggingThis = drag?.moved && drag.from === square;

              return (
                <div
                  key={square}
                  data-square={square}
                  aria-label={`${square}${piece ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ""}`}
                  className="relative grid place-items-center cursor-pointer"
                  style={{
                    backgroundColor: isDarkSq ? "var(--board-dark)" : "var(--board-light)",
                    boxShadow: isSelected
                      ? "inset 0 0 0 3px var(--primary)"
                      : isDrop
                        ? "inset 0 0 0 3px var(--signal-teal)"
                        : isTo
                          ? "inset 0 0 0 3px rgba(125, 249, 255, 0.85)"
                          : isFrom
                            ? "inset 0 0 0 3px rgba(210, 255, 0, 0.85)"
                            : undefined,
                  }}
                >
                  {isCheck && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(239,68,68,0.68), rgba(239,68,68,0) 72%)",
                      }}
                    />
                  )}

                  {legal && (
                    <div
                      className={`pointer-events-none absolute rounded-full ${
                        legal.capture
                          ? "h-[78%] w-[78%] border-[3px] border-black/35 bg-transparent"
                          : "h-[26%] w-[26%] bg-black/35"
                      }`}
                    />
                  )}

                  {piece && (
                    <span
                      className={`pointer-events-none block h-[82%] w-[82%] ${
                        isDraggingThis ? "z-20" : ""
                      }`}
                      style={
                        isDraggingThis && drag
                          ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.06)` }
                          : undefined
                      }
                    >
                      <ChessPieceSvg type={piece.type} color={piece.color} />
                    </span>
                  )}

                  {displayRow === 7 && (
                    <span
                      className={`pointer-events-none absolute bottom-0.5 right-1 font-mono text-[9.5px] font-semibold opacity-75 ${
                        isDarkSq ? "text-[#eef2f6]" : "text-[#334155]"
                      }`}
                    >
                      {FILES[c]}
                    </span>
                  )}
                  {displayCol === 0 && (
                    <span
                      className={`pointer-events-none absolute left-1 top-0.5 font-mono text-[9.5px] font-semibold opacity-75 ${
                        isDarkSq ? "text-[#eef2f6]" : "text-[#334155]"
                      }`}
                    >
                      {8 - r}
                    </span>
                  )}
                </div>
              );
            }),
          )}
        </div>

        {/* SVG Move & Best Move Arrows */}
        <svg
          viewBox="0 0 8 8"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {lastFrom && lastTo && (
            <ArrowShape from={lastFrom} to={lastTo} color="#D2FF00" flipped={flipped} />
          )}
          {bestArrow && (
            <ArrowShape
              from={bestArrow.from}
              to={bestArrow.to}
              color="#7DF9FF"
              flipped={flipped}
            />
          )}
        </svg>

        {/* Promotion Picker */}
        {pendingPromo && (
          <div
            role="group"
            aria-label="Choose promotion piece"
            className="absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 gap-1.5 rounded-xl border border-border bg-card p-2 shadow-2xl"
          >
            {(["q", "r", "b", "n"] as PieceSymbol[]).map((p) => (
              <button
                key={p}
                type="button"
                aria-label={`Promote to ${p}`}
                onClick={() => applyMove(pendingPromo.from, pendingPromo.to, p)}
                className="grid h-12 w-12 place-items-center rounded-lg border border-border bg-[var(--well)] p-1.5 hover:border-primary cursor-pointer"
              >
                <ChessPieceSvg type={p} color={chess.turn()} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  },
);
