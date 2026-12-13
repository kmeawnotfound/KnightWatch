import { useRef, useState } from "react";
import { Cpu, Moon, Play, Sun, Upload } from "lucide-react";

import demoCleanImg from "@/assets/images/demo_clean_classical_1797141667284.jpg";
import demoSuspectImg from "@/assets/images/demo_suspect_silicon_1797141669451.jpg";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { CornerMarks } from "./CornerMarks";
import type { ScanTab } from "./Header";
import { SpotlightTiltCard } from "./SpotlightTiltCard";

export interface LichessScanInput {
  username: string;
  perf: string;
  max_games: number;
  engine: string;
  depth: number;
  samples: number;
  include_unrated: boolean;
  reanalyze: boolean;
}

export interface ChessComScanInput {
  username: string;
  time_class: string;
  max_games: number;
  engine: string;
  depth: number;
  samples: number;
  include_unrated: boolean;
}

export interface PgnScanInput {
  pgn: string;
  player: string | null;
  max_games: number;
  engine: string;
  depth: number;
  samples: number;
}

interface ScannerConsoleProps {
  activeTab: ScanTab;
  onTabChange: (tab: ScanTab) => void;
  depth: string;
  onDepthChange: (depth: string) => void;
  engineText: string;
  engineState: "ok" | "warn" | "loading";
  isDark: boolean;
  onToggleTheme: () => void;
  disabled: boolean;
  onWarmEngine: () => void;
  onSubmitLichess: (input: LichessScanInput) => void;
  onSubmitChessCom: (input: ChessComScanInput) => void;
  onSubmitPgn: (input: PgnScanInput) => void;
  onLoadDemo: (kind: "clean" | "suspect") => void;
}

export function ScannerConsole({
  activeTab,
  onTabChange,
  depth,
  onDepthChange,
  engineText,
  engineState,
  isDark,
  onToggleTheme,
  disabled,
  onWarmEngine,
  onSubmitLichess,
  onSubmitChessCom,
  onSubmitPgn,
  onLoadDemo,
}: ScannerConsoleProps) {
  // Lichess form state
  const [liUser, setLiUser] = useState("");
  const [liPerf, setLiPerf] = useState("all");
  const [liMax, setLiMax] = useState("50");
  const [liEngine, setLiEngine] = useState("auto");
  const [liSamples, setLiSamples] = useState("12");
  const [liUnrated, setLiUnrated] = useState(false);
  const [liReanalyze, setLiReanalyze] = useState(false);

  // Chess.com form state
  const [ccUser, setCcUser] = useState("");
  const [ccPerf, setCcPerf] = useState("all");
  const [ccMax, setCcMax] = useState("50");
  const [ccEngine, setCcEngine] = useState("auto");
  const [ccSamples, setCcSamples] = useState("12");
  const [ccUnrated, setCcUnrated] = useState(false);

  // PGN form state
  const [pgnPlayer, setPgnPlayer] = useState("");
  const [pgnMax, setPgnMax] = useState("50");
  const [pgnText, setPgnText] = useState("");
  const [pgnEngine, setPgnEngine] = useState("auto");
  const [pgnSamples, setPgnSamples] = useState("12");
  const [isDraggingPgn, setIsDraggingPgn] = useState(false);

  // Image fallbacks for demo cards
  const [cleanImgBroken, setCleanImgBroken] = useState(false);
  const [suspectImgBroken, setSuspectImgBroken] = useState(false);

  const liInputRef = useRef<HTMLInputElement>(null);
  const ccInputRef = useRef<HTMLInputElement>(null);
  const pgnFileRef = useRef<HTMLInputElement>(null);

  const handlePgnFile = async (file: File) => {
    const text = await file.text();
    setPgnText(text);
    onWarmEngine();
  };

  return (
    <SpotlightTiltCard
      as="section"
      id="scanner-console"
      tilt={false}
      cursorLabel="SCAN"
      className="relative scroll-mt-28 rounded-2xl border border-border bg-card p-6 sm:p-8 mb-6"
    >
      <CornerMarks />
      <Tabs
        value={activeTab}
        onValueChange={(val) => onTabChange(val as ScanTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 border-b border-[var(--border-soft)] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="lichess">Lichess scan</TabsTrigger>
            <TabsTrigger value="chesscom">Chess.com scan</TabsTrigger>
            <TabsTrigger value="pgn">Paste PGN</TabsTrigger>
            <TabsTrigger value="demo">Demo reports</TabsTrigger>
          </TabsList>

          <div className="flex items-center justify-between gap-4 lg:justify-end">
            <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
              <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Engine</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  engineState === "ok"
                    ? "text-[var(--signal-clean)] font-medium"
                    : engineState === "warn"
                      ? "text-[var(--signal-caution)] font-medium"
                      : "text-foreground"
                }
              >
                {engineText}
              </span>
            </div>

            <div className="flex items-center rounded-lg border border-border bg-[var(--well)] p-0.5">
              <button
                type="button"
                onClick={() => isDark && onToggleTheme()}
                aria-label="Switch to Alabaster light theme"
                aria-pressed={!isDark}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  !isDark
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Alabaster</span>
              </button>
              <button
                type="button"
                onClick={() => !isDark && onToggleTheme()}
                aria-label="Switch to Obsidian dark theme"
                aria-pressed={isDark}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isDark
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Obsidian</span>
              </button>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------ Lichess Scan */}
        <TabsContent value="lichess">
          <form
            onFocus={onWarmEngine}
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitLichess({
                username: liUser.trim(),
                perf: liPerf,
                max_games: Number(liMax),
                engine: liEngine,
                depth: Number(depth),
                samples: Number(liSamples),
                include_unrated: liUnrated,
                reanalyze: liReanalyze,
              });
            }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="li-username" className="text-xs font-semibold text-foreground">
                  Lichess username
                </label>
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="text-muted-foreground">Try:</span>
                  {["DrNykterstein", "Firouzja2003", "DanielNaroditsky"].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => {
                        setLiUser(sample);
                        onWarmEngine();
                        liInputRef.current?.focus();
                      }}
                      className="font-mono text-muted-foreground hover:text-primary hover:underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
              <Input
                ref={liInputRef}
                id="li-username"
                value={liUser}
                onChange={(e) => setLiUser(e.target.value)}
                placeholder="e.g. DrNykterstein"
                maxLength={60}
                required
              />
              <p className="text-xs text-muted-foreground">
                Public games stream anonymously via Lichess NDJSON export. No login required.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Time control</label>
                <Select value={liPerf} onValueChange={setLiPerf}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All standard</SelectItem>
                    <SelectItem value="bullet">Bullet</SelectItem>
                    <SelectItem value="blitz">Blitz</SelectItem>
                    <SelectItem value="rapid">Rapid</SelectItem>
                    <SelectItem value="classical">Classical</SelectItem>
                    <SelectItem value="ultraBullet">UltraBullet</SelectItem>
                    <SelectItem value="correspondence">Correspondence</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Games to scan</label>
                <Select value={liMax} onValueChange={setLiMax}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="250">250</SelectItem>
                    <SelectItem value="500">500</SelectItem>
                    <SelectItem value="0">All (slow)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Engine mode</label>
                <Select value={liEngine} onValueChange={setLiEngine}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto (recommended)</SelectItem>
                    <SelectItem value="lichess">Existing Lichess analysis</SelectItem>
                    <SelectItem value="stockfish">Force Stockfish WASM</SelectItem>
                    <SelectItem value="cloud">Lichess cloud eval</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Stockfish depth</label>
                <Select value={depth} onValueChange={onDepthChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 — fastest</SelectItem>
                    <SelectItem value="12">12 — fast</SelectItem>
                    <SelectItem value="14">14 — balanced</SelectItem>
                    <SelectItem value="16">16 — thorough</SelectItem>
                    <SelectItem value="18">18 — slow</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Positions / game</label>
                <Select value={liSamples} onValueChange={setLiSamples}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12</SelectItem>
                    <SelectItem value="24">24</SelectItem>
                    <SelectItem value="40">40</SelectItem>
                    <SelectItem value="0">All moves</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2.5 text-sm text-muted-foreground cursor-pointer select-none">
                <Checkbox
                  checked={liUnrated}
                  onCheckedChange={(checked) => setLiUnrated(Boolean(checked))}
                />
                <span>Include unrated games</span>
              </label>
              <label className="inline-flex items-center gap-2.5 text-sm text-muted-foreground cursor-pointer select-none">
                <Checkbox
                  checked={liReanalyze}
                  onCheckedChange={(checked) => setLiReanalyze(Boolean(checked))}
                />
                <span>Re-analyse games that already have Lichess analysis</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border-soft)] pt-4">
              <Button type="submit" disabled={disabled}>
                <Play className="h-3.5 w-3.5 fill-current" />
                Start Lichess scan
              </Button>
              <span className="text-xs text-muted-foreground">
                Parallel WebAssembly pool uses available CPU cores; 50 games usually finish in 1–3
                minutes.
              </span>
            </div>
          </form>
        </TabsContent>

        {/* ------------------------------------------------ Chess.com Scan */}
        <TabsContent value="chesscom">
          <form
            onFocus={onWarmEngine}
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitChessCom({
                username: ccUser.trim(),
                time_class: ccPerf,
                max_games: Number(ccMax),
                engine: ccEngine,
                depth: Number(depth),
                samples: Number(ccSamples),
                include_unrated: ccUnrated,
              });
            }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="cc-username" className="text-xs font-semibold text-foreground">
                    Chess.com username
                  </label>
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="text-muted-foreground">Try:</span>
                    {["Hikaru", "MagnusCarlsen"].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          setCcUser(sample);
                          onWarmEngine();
                          ccInputRef.current?.focus();
                        }}
                        className="font-mono text-muted-foreground hover:text-primary hover:underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
                <Input
                  ref={ccInputRef}
                  id="cc-username"
                  value={ccUser}
                  onChange={(e) => setCcUser(e.target.value)}
                  placeholder="e.g. Hikaru"
                  maxLength={60}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Uses Chess.com&apos;s public monthly archive API. No login required.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground block">Time control</label>
                <Select value={ccPerf} onValueChange={setCcPerf}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All standard</SelectItem>
                    <SelectItem value="bullet">Bullet</SelectItem>
                    <SelectItem value="blitz">Blitz</SelectItem>
                    <SelectItem value="rapid">Rapid</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Games to scan</label>
                <Select value={ccMax} onValueChange={setCcMax}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="250">250</SelectItem>
                    <SelectItem value="500">500</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Engine mode</label>
                <Select value={ccEngine} onValueChange={setCcEngine}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto (recommended)</SelectItem>
                    <SelectItem value="stockfish">Force Stockfish WASM</SelectItem>
                    <SelectItem value="cloud">Lichess cloud eval</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Stockfish depth</label>
                <Select value={depth} onValueChange={onDepthChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 — fastest</SelectItem>
                    <SelectItem value="12">12 — fast</SelectItem>
                    <SelectItem value="14">14 — balanced</SelectItem>
                    <SelectItem value="16">16 — thorough</SelectItem>
                    <SelectItem value="18">18 — slow</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Positions / game</label>
                <Select value={ccSamples} onValueChange={setCcSamples}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12</SelectItem>
                    <SelectItem value="24">24</SelectItem>
                    <SelectItem value="40">40</SelectItem>
                    <SelectItem value="0">All moves</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="inline-flex items-center gap-2.5 text-sm text-muted-foreground cursor-pointer select-none">
                <Checkbox
                  checked={ccUnrated}
                  onCheckedChange={(checked) => setCcUnrated(Boolean(checked))}
                />
                <span>Include unrated games</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border-soft)] pt-4">
              <Button type="submit" disabled={disabled}>
                <Play className="h-3.5 w-3.5 fill-current" />
                Start Chess.com scan
              </Button>
              <span className="text-xs text-muted-foreground">
                Downloads up to the last 12 months of public games and evaluates locally.
              </span>
            </div>
          </form>
        </TabsContent>

        {/* ------------------------------------------------ Paste PGN */}
        <TabsContent value="pgn">
          <form
            onFocus={onWarmEngine}
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitPgn({
                pgn: pgnText.trim(),
                player: pgnPlayer.trim() || null,
                max_games: Number(pgnMax),
                engine: pgnEngine,
                depth: Number(depth),
                samples: Number(pgnSamples),
              });
            }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="pgn-player" className="text-xs font-semibold text-foreground">
                  Player to analyse
                </label>
                <Input
                  id="pgn-player"
                  value={pgnPlayer}
                  onChange={(e) => setPgnPlayer(e.target.value)}
                  placeholder="Name exactly as it appears in the PGN"
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank to analyse White in every game.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Maximum games</label>
                <Select value={pgnMax} onValueChange={setPgnMax}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="250">250</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pgn-text" className="text-xs font-semibold text-foreground">
                  PGN source
                </label>
                <div>
                  <input
                    ref={pgnFileRef}
                    type="file"
                    accept=".pgn,.txt,application/x-chess-pgn,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handlePgnFile(file);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => pgnFileRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Load .pgn file
                  </Button>
                </div>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingPgn(true);
                }}
                onDragLeave={() => setIsDraggingPgn(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingPgn(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handlePgnFile(file);
                }}
                className={`rounded-lg transition-colors ${
                  isDraggingPgn ? "ring-2 ring-primary bg-primary/5" : ""
                }`}
              >
                <Textarea
                  id="pgn-text"
                  rows={7}
                  value={pgnText}
                  onChange={(e) => setPgnText(e.target.value)}
                  placeholder={'[Event "..."]\n[White "..."]\n[Black "..."]\n\n1. e4 e5 2. Nf3 Nc6 ...'}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Drop a <code className="font-mono text-[var(--signal-teal)]">.pgn</code> file or
                paste text. Lichess <code className="font-mono text-[var(--signal-teal)]">[%eval]</code>{" "}
                and <code className="font-mono text-[var(--signal-teal)]">[%clk]</code> tags are
                preserved.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Engine mode</label>
                <Select value={pgnEngine} onValueChange={setPgnEngine}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto</SelectItem>
                    <SelectItem value="lichess">Annotations only</SelectItem>
                    <SelectItem value="stockfish">Stockfish WASM</SelectItem>
                    <SelectItem value="cloud">Lichess cloud eval</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Depth</label>
                <Select value={depth} onValueChange={onDepthChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 — fastest</SelectItem>
                    <SelectItem value="12">12 — fast</SelectItem>
                    <SelectItem value="14">14 — balanced</SelectItem>
                    <SelectItem value="16">16 — thorough</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Positions / game</label>
                <Select value={pgnSamples} onValueChange={setPgnSamples}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12</SelectItem>
                    <SelectItem value="24">24</SelectItem>
                    <SelectItem value="40">40</SelectItem>
                    <SelectItem value="0">All moves</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border-soft)] pt-4">
              <Button type="submit" disabled={disabled}>
                <Play className="h-3.5 w-3.5 fill-current" />
                Analyse PGN
              </Button>
              <span className="text-xs text-muted-foreground">
                Runs completely offline once loaded; nothing leaves your device.
              </span>
            </div>
          </form>
        </TabsContent>

        {/* ------------------------------------------------ Demo Reports */}
        <TabsContent value="demo">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <button
              type="button"
              onClick={() => onLoadDemo("clean")}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-[var(--well)] text-left transition-colors hover:border-primary cursor-pointer"
            >
              <div className="relative h-44 w-full overflow-hidden border-b border-[var(--border-soft)] bg-card">
                {cleanImgBroken ? (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                    Classical Broadcast
                  </div>
                ) : (
                  <img
                    src={demoCleanImg}
                    alt="Classical wooden tournament chessboard in warm lamp light"
                    referrerPolicy="no-referrer"
                    onError={() => setCleanImgBroken(true)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                  <span className="font-semibold text-[var(--signal-clean)]">Clean control</span>
                  <span aria-hidden="true">·</span>
                  <span>Score 22 / 100</span>
                </div>
                <h3 className="font-heading text-lg font-semibold tracking-[-0.025em] text-foreground">
                  GM broadcast sample
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Eight real classical games from a public Lichess broadcast. Demonstrates natural
                  human error variance.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onLoadDemo("suspect")}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-[var(--well)] text-left transition-colors hover:border-primary cursor-pointer"
            >
              <div className="relative h-44 w-full overflow-hidden border-b border-[var(--border-soft)] bg-card">
                {suspectImgBroken ? (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                    Synthetic Engine Demo
                  </div>
                ) : (
                  <img
                    src={demoSuspectImg}
                    alt="Faceted dark titanium chess knight with gold highlights"
                    referrerPolicy="no-referrer"
                    onError={() => setSuspectImgBroken(true)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                  <span className="font-semibold text-[var(--signal-alert)]">Synthetic suspect</span>
                  <span aria-hidden="true">·</span>
                  <span>Score 89 / 100</span>
                </div>
                <h3 className="font-heading text-lg font-semibold tracking-[-0.025em] text-foreground">
                  Engine-assisted demo
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Six generated games where Black plays top engine lines under two seconds.
                  Fictional player fixture.
                </p>
              </div>
            </button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Precomputed calibration fixtures for testing the reporting deck without an external
            account.
          </p>
        </TabsContent>
      </Tabs>

      {/* Workstation live telemetry ticker bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground/80">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              disabled
                ? "bg-[var(--signal-caution)] animate-pulse"
                : engineState === "ok"
                  ? "bg-primary"
                  : "bg-muted-foreground"
            }`}
            aria-hidden="true"
          />
          <span>
            {disabled
              ? "[SCAN ACTIVE · BACKGROUND FX PAUSED FOR THREAD THROUGHPUT]"
              : engineState === "ok"
                ? "[WASM READY] · [0 BYTES UPLOADED] · [INDEXEDDB MOUNTED]"
                : `[${engineText.toUpperCase()}] · [0 BYTES UPLOADED] · [INDEXEDDB MOUNTED]`}
          </span>
        </div>
        <span className="tabular-nums text-muted-foreground/60">
          {`[DEPTH ${depth}] · [LOCAL CLIENT WORKER]`}
        </span>
      </div>
    </SpotlightTiltCard>
  );
}
