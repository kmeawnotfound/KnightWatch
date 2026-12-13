import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";

import type { GameMetrics } from "../lib/types";
import { byId, clearNode, el } from "./dom";
import { gameMoves, type MoveView } from "./view-types";

const NS = "http://www.w3.org/2000/svg";

function createPieceSvg(type: string, color: "w" | "b"): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 45 45");
  svg.setAttribute("aria-hidden", "true");
  const isWhite = color === "w";
  const fill = isWhite ? "#f8f6f0" : "#1a2029";
  const stroke = isWhite ? "#1e242d" : "#10141a";
  const detail = isWhite ? "#1e242d" : "#dce3ec";

  const g = document.createElementNS(NS, "g");
  g.setAttribute("fill", fill);
  g.setAttribute("stroke", stroke);
  g.setAttribute("stroke-width", "1.5");
  g.setAttribute("stroke-linecap", "round");
  g.setAttribute("stroke-linejoin", "round");

  const add = (tag: "path" | "circle", attrs: Record<string, string>) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    g.appendChild(node);
  };

  if (type === "p") {
    add("path", {
      d: "M 22.5,9 C 19.5,9 17.5,11.2 17.5,14 C 17.5,15.6 18.3,17 19.5,17.9 C 16.9,19.3 15.2,22 15.2,25.2 C 15.2,27.3 16.1,29.2 17.5,30.5 L 14,34 L 12,37 L 33,37 L 31,34 L 27.5,30.5 C 28.9,29.2 29.8,27.3 29.8,25.2 C 29.8,22 28.1,19.3 25.5,17.9 C 26.7,17 27.5,15.6 27.5,14 C 27.5,11.2 25.5,9 22.5,9 Z",
    });
    if (!isWhite) {
      add("path", { d: "M 14.5,34.5 L 30.5,34.5", fill: "none", stroke: detail, "stroke-width": "1" });
    }
  } else if (type === "r") {
    add("path", { d: "M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 Z" });
    add("path", { d: "M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 Z" });
    add("path", { d: "M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" });
    add("path", { d: "M 34,14 L 31,17 L 14,17 L 11,14" });
    add("path", { d: "M 31,17 L 31,29.5 L 14,29.5 L 14,17" });
    add("path", { d: "M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" });
    if (!isWhite) {
      add("path", { d: "M 14,17 L 31,17 M 14,29.5 L 31,29.5 M 12.5,32 L 32.5,32", fill: "none", stroke: detail, "stroke-width": "1" });
    }
  } else if (type === "n") {
    add("path", { d: "M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" });
    add("path", { d: "M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" });
    add("circle", { cx: "15", cy: "15.5", r: "0.9", fill: detail, stroke: detail });
    if (!isWhite) {
      add("path", { d: "M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,37 L 35.2,37.5", fill: "none", stroke: detail, "stroke-width": "1" });
    }
  } else if (type === "b") {
    add("path", { d: "M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 Z" });
    add("path", { d: "M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 Z" });
    add("circle", { cx: "22.5", cy: "8", r: "2.5" });
    add("path", { d: "M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18", fill: "none", stroke: detail, "stroke-width": "1.2" });
  } else if (type === "q") {
    add("circle", { cx: "6", cy: "12", r: "2.4" });
    add("circle", { cx: "14", cy: "9", r: "2.4" });
    add("circle", { cx: "22.5", cy: "8", r: "2.4" });
    add("circle", { cx: "31", cy: "9", r: "2.4" });
    add("circle", { cx: "39", cy: "12", r: "2.4" });
    add("path", { d: "M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 Z" });
    add("path", { d: "M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 Z" });
    add("path", { d: "M 11.5,30 C 15,29 30,29 33.5,30 M 12,33.5 C 18,32.5 27,32.5 33,33.5", fill: "none", stroke: detail, "stroke-width": "1.1" });
  } else if (type === "k") {
    add("path", { d: "M 22.5,11.63 L 22.5,6 M 20,8 L 25,8", fill: "none", stroke: isWhite ? "#1e242d" : "#dce3ec", "stroke-width": "1.6" });
    add("path", { d: "M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" });
    add("path", { d: "M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 Z" });
    add("path", { d: "M 11.5,30 C 17,27 27,27 32.5,30 M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5 M 11.5,37 C 17,34 27,34 32.5,37", fill: "none", stroke: detail, "stroke-width": "1.1" });
  }

  svg.appendChild(g);
  return svg;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export type BoardMoveResult = "matched" | "variation";

type BoardCallback = (result: BoardMoveResult) => void;

interface VariationMove {
  san: string;
  from: Square;
  to: Square;
}

interface LegalTarget {
  promotion: PieceSymbol | null;
  capture: boolean;
}

interface BoardState {
  game: GameMetrics | null;
  moves: MoveView[];
  index: number;
  chess: Chess;
  flipped: boolean;
  selected: Square | null;
  legal: Map<string, LegalTarget>;
  lastFrom: string | null;
  lastTo: string | null;
  variation: VariationMove[];
  onChange: BoardCallback | null;
}

interface DragState {
  from: Square;
  startX: number;
  startY: number;
  moved: boolean;
  wasSelected: boolean;
  piece: HTMLElement | null;
  drop: Square | null;
}

const st: BoardState = {
  game: null,
  moves: [],
  index: 0,
  chess: new Chess(),
  flipped: false,
  selected: null,
  legal: new Map(),
  lastFrom: null,
  lastTo: null,
  variation: [],
  onChange: null,
};

let boardEl: HTMLElement | null = null;
let arrowsEl: SVGSVGElement | null = null;
let pickerEl: HTMLElement | null = null;
let drag: DragState | null = null;
let pendingPromotion: { from: Square; to: Square } | null = null;
let bound = false;

/** Replay UCI moves from the standard starting position. */
function replay(moves: MoveView[], count: number): Chess | null {
  const chess = new Chess();
  const limit = Math.max(0, Math.min(count, moves.length));
  for (let i = 0; i < limit; i += 1) {
    const uci = moves[i].uci;
    if (!uci || uci.length < 4) return null;
    try {
      chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.slice(4) || undefined,
      });
    } catch {
      return null;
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

function drawArrow(
  svg: SVGSVGElement,
  from: string,
  to: string,
  color: string,
  flipped: boolean,
): void {
  const [fx, fy] = squareCenter(from, flipped);
  const [tx, ty] = squareCenter(to, flipped);
  const dx = tx - fx;
  const dy = ty - fy;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return;

  const ux = dx / len;
  const uy = dy / len;
  const startX = fx + ux * 0.3;
  const startY = fy + uy * 0.3;
  const tipX = tx - ux * 0.14;
  const tipY = ty - uy * 0.14;
  const baseX = tipX - ux * 0.36;
  const baseY = tipY - uy * 0.36;
  const px = -uy;
  const py = ux;

  const line = document.createElementNS(NS, "line");
  line.setAttribute("x1", String(startX));
  line.setAttribute("y1", String(startY));
  line.setAttribute("x2", String(baseX));
  line.setAttribute("y2", String(baseY));
  line.setAttribute("stroke", color);
  line.setAttribute("stroke-width", "0.16");
  line.setAttribute("stroke-linecap", "round");
  line.setAttribute("opacity", "0.92");
  svg.appendChild(line);

  const head = document.createElementNS(NS, "polygon");
  const w = 0.26;
  head.setAttribute(
    "points",
    [
      `${tipX},${tipY}`,
      `${baseX + px * w},${baseY + py * w}`,
      `${baseX - px * w},${baseY - py * w}`,
    ].join(" "),
  );
  head.setAttribute("fill", color);
  head.setAttribute("opacity", "0.92");
  svg.appendChild(head);
}

function kingSquare(chess: Chess): Square | null {
  const turn = chess.turn();
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === "k" && cell.color === turn) return cell.square;
    }
  }
  return null;
}

function squareAtPoint(x: number, y: number): Square | null {
  const element = document.elementFromPoint(x, y);
  const cell = element?.closest<HTMLElement>(".board-square");
  const square = cell?.dataset.square;
  return square ? (square as Square) : null;
}

function render(): void {
  if (!boardEl || !arrowsEl) return;
  const chess = st.chess;
  const board = chess.board();
  const checkSquare = chess.isCheck() ? kingSquare(chess) : null;

  clearNode(boardEl);
  clearNode(arrowsEl);

  const rowOrder = [0, 1, 2, 3, 4, 5, 6, 7];
  const colOrder = [0, 1, 2, 3, 4, 5, 6, 7];
  if (st.flipped) {
    rowOrder.reverse();
    colOrder.reverse();
  }

  for (const r of rowOrder) {
    for (const c of colOrder) {
      const piece = board[r][c];
      const square = `${FILES[c]}${8 - r}` as Square;
      const dark = (r + c) % 2 === 1;
      const cell = el("div", `board-square ${dark ? "dark" : "light"}`);
      cell.dataset.square = square;
      if (square === st.lastFrom) cell.classList.add("from");
      if (square === st.lastTo) cell.classList.add("to");
      if (st.selected === square) cell.classList.add("selected");
      if (checkSquare === square) cell.classList.add("check");

      const target = st.legal.get(square);
      if (target) {
        cell.classList.add("legal");
        if (target.capture) cell.classList.add("capture");
      }

      cell.setAttribute(
        "aria-label",
        `${square}${piece ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ""}`,
      );

      if (piece) {
        const pieceEl = el("span", `board-piece ${piece.color === "w" ? "white" : "black"}`);
        pieceEl.dataset.piece = piece.type;
        pieceEl.appendChild(createPieceSvg(piece.type, piece.color));
        cell.appendChild(pieceEl);
      }

      const displayRow = rowOrder.indexOf(r);
      const displayCol = colOrder.indexOf(c);
      if (displayRow === 7) cell.appendChild(el("span", "board-coord file", FILES[c]));
      if (displayCol === 0) cell.appendChild(el("span", "board-coord rank", String(8 - r)));

      boardEl.appendChild(cell);
    }
  }

  if (st.lastFrom && st.lastTo) {
    drawArrow(arrowsEl, st.lastFrom, st.lastTo, "#e6b85c", st.flipped);
    const lastGame = !st.variation.length && st.index > 0 ? st.moves[st.index - 1] : null;
    if (
      lastGame?.best_uci &&
      lastGame.best_uci.length >= 4 &&
      lastGame.best_uci !== lastGame.uci
    ) {
      drawArrow(
        arrowsEl,
        lastGame.best_uci.slice(0, 2),
        lastGame.best_uci.slice(2, 4),
        "#2dd4bf",
        st.flipped,
      );
    }
  }
}

function notify(result: BoardMoveResult): void {
  st.onChange?.(result);
}

function clearSelection(): void {
  st.selected = null;
  st.legal.clear();
  render();
}

function select(square: Square): void {
  const piece = st.chess.get(square);
  if (!piece || piece.color !== st.chess.turn()) {
    clearSelection();
    return;
  }
  st.selected = square;
  st.legal.clear();
  const moves = st.chess.moves({ square, verbose: true });
  for (const move of moves) {
    const capture = Boolean(move.captured) || move.flags.includes("e");
    const existing = st.legal.get(move.to);
    if (!existing) {
      st.legal.set(move.to, { promotion: move.promotion ?? null, capture });
    } else if (move.promotion) {
      existing.promotion = move.promotion;
    }
  }
  render();
}

function hidePromotion(): void {
  pickerEl?.classList.add("hidden");
}

function showPromotion(square: Square): void {
  if (!pickerEl) return;
  const color = st.chess.turn();
  pickerEl.querySelectorAll<HTMLButtonElement>("[data-promotion]").forEach((button) => {
    clearNode(button);
    button.appendChild(createPieceSvg(button.dataset.promotion || "q", color));
    button.classList.toggle("white", color === "w");
    button.classList.toggle("black", color === "b");
  });
  pickerEl.dataset.square = square;
  pickerEl.classList.remove("hidden");
}

function cancelPromotion(rerender = true): void {
  pendingPromotion = null;
  hidePromotion();
  if (rerender) {
    st.selected = null;
    st.legal.clear();
    render();
  }
}

function applyMove(from: Square, to: Square, promotion?: PieceSymbol): void {
  const gameMove = st.moves[st.index];
  const uci = `${from}${to}${promotion ?? ""}`;
  const matched = !st.variation.length && Boolean(gameMove) && gameMove.uci === uci;

  let move: Move;
  try {
    move = st.chess.move({ from, to, promotion });
  } catch {
    clearSelection();
    return;
  }

  st.selected = null;
  st.legal.clear();
  pendingPromotion = null;
  hidePromotion();

  if (matched) {
    // Let the modal advance the review to the next game ply.
    notify("matched");
    return;
  }

  st.variation.push({ san: move.san, from: move.from, to: move.to });
  st.lastFrom = move.from;
  st.lastTo = move.to;
  render();
  notify("variation");
}

function attemptMove(from: Square, to: Square, promotion?: PieceSymbol): void {
  const target = st.legal.get(to);
  if (!target) {
    clearSelection();
    return;
  }
  if (!promotion && target.promotion) {
    pendingPromotion = { from, to };
    showPromotion(to);
    return;
  }
  applyMove(from, to, promotion ?? target.promotion ?? undefined);
}

function updateDropHighlight(target: Square | null): void {
  boardEl?.querySelectorAll(".board-square.drop").forEach((node) => node.classList.remove("drop"));
  if (!target) return;
  const cell = boardEl?.querySelector<HTMLElement>(
    `.board-square[data-square="${target}"]`,
  );
  cell?.classList.add("drop");
}

function cleanupDrag(): void {
  if (drag?.piece) {
    drag.piece.style.transform = "";
    drag.piece.style.pointerEvents = "";
    drag.piece.classList.remove("dragging");
  }
  updateDropHighlight(null);
  drag = null;
}

function onPointerDown(event: PointerEvent): void {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (pendingPromotion) {
    cancelPromotion();
    return;
  }

  const cell = (event.target as HTMLElement).closest<HTMLElement>(".board-square");
  const square = cell?.dataset.square as Square | undefined;
  if (!cell || !square) return;

  if (st.selected && st.legal.has(square)) {
    event.preventDefault();
    attemptMove(st.selected, square);
    return;
  }

  const piece = st.chess.get(square);
  if (piece && piece.color === st.chess.turn()) {
    const wasSelected = st.selected === square;
    if (!wasSelected) select(square);
    const pieceEl =
      boardEl?.querySelector<HTMLElement>(
        `.board-square[data-square="${square}"] .board-piece`,
      ) ?? null;
    drag = {
      from: square,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      wasSelected,
      piece: pieceEl,
      drop: null,
    };
    try {
      boardEl?.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture may be unavailable */
    }
    return;
  }

  if (st.selected) clearSelection();
}

function onPointerMove(event: PointerEvent): void {
  if (!drag) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;

  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    drag.piece?.classList.add("dragging");
    if (drag.piece) drag.piece.style.pointerEvents = "none";
  }

  event.preventDefault();
  if (drag.piece) {
    drag.piece.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
  }

  const target = squareAtPoint(event.clientX, event.clientY);
  if (target !== drag.drop) {
    drag.drop = target;
    updateDropHighlight(target);
  }
}

function onPointerUp(event: PointerEvent): void {
  if (!drag) return;
  const active = drag;
  const target = squareAtPoint(event.clientX, event.clientY) ?? active.drop;
  cleanupDrag();

  if (active.moved) {
    if (target && target !== active.from) attemptMove(active.from, target);
    return;
  }

  if (active.wasSelected && (!target || target === active.from)) {
    clearSelection();
  }
}

export function initBoard(onChange: BoardCallback): void {
  st.onChange = onChange;
  if (bound) return;
  bound = true;

  const board = byId<HTMLElement>("board");
  const arrows = byId<SVGSVGElement>("board-arrows");
  const picker = byId<HTMLElement>("promotion-picker");
  boardEl = board;
  arrowsEl = arrows;
  pickerEl = picker;

  board.addEventListener("pointerdown", onPointerDown);
  board.addEventListener("pointermove", onPointerMove);
  board.addEventListener("pointerup", onPointerUp);
  board.addEventListener("pointercancel", cleanupDrag);

  picker.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-promotion]");
    if (!button) return;
    const pending = pendingPromotion;
    if (!pending) return;
    const piece = (button.dataset.promotion || "q") as PieceSymbol;
    pendingPromotion = null;
    hidePromotion();
    applyMove(pending.from, pending.to, piece);
  });

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && pendingPromotion) {
        event.preventDefault();
        event.stopPropagation();
        cancelPromotion();
      }
    },
    true,
  );
}

export function showGamePosition(game: GameMetrics, index: number, flipped: boolean): void {
  st.game = game;
  st.moves = gameMoves(game);
  st.index = Math.max(0, Math.min(index, st.moves.length));
  st.flipped = flipped;
  st.variation = [];
  st.selected = null;
  st.legal.clear();
  pendingPromotion = null;
  hidePromotion();

  st.chess = replay(st.moves, st.index) ?? new Chess();
  const last = st.index > 0 ? st.moves[st.index - 1] : null;
  st.lastFrom = last?.uci ? last.uci.slice(0, 2) : null;
  st.lastTo = last?.uci ? last.uci.slice(2, 4) : null;
  render();
}

export function setBoardFlipped(flipped: boolean): void {
  st.flipped = flipped;
  render();
}

export function undoBoardMove(): void {
  if (!st.variation.length) return;
  st.chess.undo();
  st.variation.pop();
  st.selected = null;
  st.legal.clear();
  pendingPromotion = null;
  hidePromotion();

  if (!st.variation.length) {
    if (st.game) showGamePosition(st.game, st.index, st.flipped);
    notify("variation");
    return;
  }

  const last = st.variation[st.variation.length - 1];
  st.lastFrom = last.from;
  st.lastTo = last.to;
  render();
  notify("variation");
}

export function resetBoardVariation(): void {
  if (!st.game || !st.variation.length) return;
  showGamePosition(st.game, st.index, st.flipped);
  notify("variation");
}

export function boardSnapshot(): {
  variation: boolean;
  history: string[];
  turn: "w" | "b";
  check: boolean;
  gameOver: boolean;
} {
  return {
    variation: st.variation.length > 0,
    history: st.variation.map((move) => move.san),
    turn: st.chess.turn(),
    check: st.chess.isCheck(),
    gameOver: st.chess.isGameOver(),
  };
}
