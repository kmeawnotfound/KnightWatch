import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { GameMetrics } from "@/lib/types";
import { fmtNumber, fmtPct, scoreColor, titleCase } from "@/ui/format";

type SortKey =
  | "date"
  | "opponent"
  | "color"
  | "result"
  | "player_rating"
  | "acpl"
  | "accuracy"
  | "fast_accuracy"
  | "suspicion";

interface GamesLedgerProps {
  games: GameMetrics[];
  onSelectGame: (game: GameMetrics) => void;
}

const COLUMNS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: "date", label: "Date" },
  { key: "opponent", label: "Opponent" },
  { key: "color", label: "Side" },
  { key: "result", label: "Result" },
  { key: "player_rating", label: "Rating", numeric: true },
  { key: "acpl", label: "ACPL", numeric: true },
  { key: "accuracy", label: "Accuracy", numeric: true },
  { key: "fast_accuracy", label: "Fast acc.", numeric: true },
  { key: "suspicion", label: "Signal" },
];

export function GamesLedger({ games, onSelectGame }: GamesLedgerProps) {
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("all");
  const [colorFilter, setColorFilter] = useState("all");
  const [speedFilter, setSpeedFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("suspicion");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const speeds = useMemo(
    () => Array.from(new Set(games.map((g) => g.speed).filter(Boolean))).sort(),
    [games],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return games.filter((g) => {
      if (resultFilter !== "all" && g.result !== resultFilter) return false;
      if (colorFilter !== "all" && g.color !== colorFilter) return false;
      if (speedFilter !== "all" && g.speed !== speedFilter) return false;
      if (query) {
        const hay = `${g.opponent || ""} ${g.opening || ""} ${g.eco || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [games, search, resultFilter, colorFilter, speedFilter]);

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let av: unknown = a[sortKey];
      let bv: unknown = b[sortKey];
      if (sortKey === "date") {
        av = a.created_at || 0;
        bv = b.created_at || 0;
      }
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === "string" || typeof bv === "string") {
        return String(av).localeCompare(String(bv)) * dir;
      }
      return (Number(av) - Number(bv)) * dir;
    });
  }, [filtered, sortKey, sortDir]);

  const limit = 300;
  const shown = sorted.slice(0, limit);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between mb-4">
        <div>
          <h3 className="font-heading text-lg font-semibold tracking-[-0.025em]">Games ledger</h3>
          <p className="font-mono text-xs tabular-nums text-muted-foreground">
            {filtered.length} of {games.length} games
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search opponent or opening…"
              aria-label="Search opponent or opening"
              className="h-9 pl-8 text-xs"
            />
          </div>

          <Select value={resultFilter} onValueChange={setResultFilter}>
            <SelectTrigger className="h-9 w-[124px] text-xs" aria-label="Filter by result">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All results</SelectItem>
              <SelectItem value="win">Wins</SelectItem>
              <SelectItem value="loss">Losses</SelectItem>
              <SelectItem value="draw">Draws</SelectItem>
            </SelectContent>
          </Select>

          <Select value={colorFilter} onValueChange={setColorFilter}>
            <SelectTrigger className="h-9 w-[128px] text-xs" aria-label="Filter by colour">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Both colours</SelectItem>
              <SelectItem value="white">White</SelectItem>
              <SelectItem value="black">Black</SelectItem>
            </SelectContent>
          </Select>

          <Select value={speedFilter} onValueChange={setSpeedFilter}>
            <SelectTrigger className="h-9 w-[124px] text-xs" aria-label="Filter by speed">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All speeds</SelectItem>
              {speeds.map((s) => (
                <SelectItem key={s} value={s}>
                  {titleCase(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Table className="min-w-[860px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map((col) => {
              const active = sortKey === col.key;
              return (
                <TableHead
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  className={`cursor-pointer transition-colors hover:text-foreground ${
                    col.numeric ? "text-right" : ""
                  } ${active ? "text-primary" : ""}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {active &&
                      (sortDir === "desc" ? (
                        <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUp className="h-3 w-3" />
                      ))}
                  </span>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((game, idx) => {
            const suspicion = Number(game.suspicion) || 0;
            const acplColor =
              game.acpl === null || game.acpl === undefined
                ? "text-muted-foreground"
                : game.acpl <= 20
                  ? "text-[var(--signal-alert)]"
                  : game.acpl <= 35
                    ? "text-[var(--signal-caution)]"
                    : "text-foreground";

            return (
              <TableRow
                key={`${game.game_id}-${idx}`}
                tabIndex={0}
                onClick={() => onSelectGame(game)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectGame(game);
                  }
                }}
                className="cursor-pointer h-11"
              >
                <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                  {game.date || "—"}
                </TableCell>
                <TableCell className="max-w-[240px]">
                  <div className="font-semibold text-xs text-foreground truncate">
                    {game.opponent || "—"}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {`${titleCase(game.speed)} · ${game.opening || ""}`.replace(/ · $/, "")}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-[3px] border border-border ${
                        game.color === "white" ? "bg-[#f1f5f9]" : "bg-[#111827]"
                      }`}
                    />
                    {game.color === "white" ? "White" : "Black"}
                  </span>
                </TableCell>
                <TableCell>
                  <span
                    className={`text-xs font-semibold ${
                      game.result === "win"
                        ? "text-[var(--signal-clean)]"
                        : game.result === "loss"
                          ? "text-[var(--signal-alert)]"
                          : "text-muted-foreground"
                    }`}
                  >
                    {titleCase(game.result)}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {game.player_rating ?? "—"}
                </TableCell>
                <TableCell className={`text-right font-mono text-xs tabular-nums ${acplColor}`}>
                  {game.acpl === null || game.acpl === undefined ? "—" : fmtNumber(game.acpl, 1)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {fmtPct(game.accuracy, 1)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {game.fast_accuracy === null || game.fast_accuracy === undefined
                    ? "—"
                    : fmtPct(game.fast_accuracy, 1)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5 min-w-[116px]">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--well)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, Math.min(100, suspicion))}%`,
                          backgroundColor: scoreColor(suspicion),
                        }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono text-xs font-semibold tabular-nums">
                      {game.suspicion ?? "—"}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <p className="mt-3 text-xs text-muted-foreground">
        {!filtered.length
          ? "No games match these filters."
          : filtered.length > limit
            ? `Showing the top ${limit} of ${filtered.length} filtered games. Sort or filter to narrow the list. Click a row for move-by-move review.`
            : `${filtered.length} game${filtered.length === 1 ? "" : "s"} shown. Click a row for move-by-move review.`}
      </p>
    </section>
  );
}
