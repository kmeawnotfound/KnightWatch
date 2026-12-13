import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { AlertCircle, Download, X } from "lucide-react";
import { toast } from "sonner";

import { BentoShowcase } from "@/components/BentoShowcase";
import { CurtainPreloader } from "@/components/CurtainPreloader";
import { ForensicReticle } from "@/components/ForensicReticle";
import { GameReviewModal } from "@/components/GameReviewModal";
import { Header, type ScanTab } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { KineticMarquee } from "@/components/KineticMarquee";
import { LibraryModal } from "@/components/LibraryModal";
import { ReportWorkspace } from "@/components/ReportWorkspace";
import {
  ScannerConsole,
  type ChessComScanInput,
  type LichessScanInput,
  type PgnScanInput,
} from "@/components/ScannerConsole";
import { ScanProgress } from "@/components/ScanProgress";
import { SiliconChessCanvas } from "@/components/SiliconChessCanvas";
import { SplitHeading } from "@/components/SplitHeading";
import { StickyNarrative } from "@/components/StickyNarrative";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { closeEnginePool, defaultWorkerCount, getEnginePool } from "@/lib/engine";
import { ClientJobManager } from "@/lib/jobs";
import { saveReport } from "@/lib/storage";
import type { GameMetrics, JobSnapshot, Report } from "@/lib/types";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const THEME_KEY = "knightwatch:theme";
const FX_KEY = "knightwatch:fx";
type FxMode = "max" | "reduced";

function isReport(value: unknown): value is Report {
  if (!value || typeof value !== "object") return false;
  const r = value as Partial<Report>;
  return Boolean(r.meta && r.summary && Array.isArray(r.games));
}

export function App() {
  const jobsRef = useRef<ClientJobManager | null>(null);
  if (!jobsRef.current) jobsRef.current = new ClientJobManager();

  const lenisRef = useRef<Lenis | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      return saved ? saved !== "alabaster" : true;
    } catch {
      return true;
    }
  });

  const [fxMode, setFxMode] = useState<FxMode>(() => {
    try {
      const saved = window.localStorage.getItem(FX_KEY);
      if (saved === "reduced" || saved === "max") return saved;
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "max";
    } catch {
      return "max";
    }
  });

  const [activeTab, setActiveTab] = useState<ScanTab>("lichess");
  const [depth, setDepth] = useState<string>("12");
  const [engineText, setEngineText] = useState("Checking engine…");
  const [engineState, setEngineState] = useState<"ok" | "warn" | "loading">("loading");
  const warmStartedRef = useRef(false);

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobSnapshot, setJobSnapshot] = useState<JobSnapshot | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ title: string; message: string } | null>(null);

  const [modalGame, setModalGame] = useState<{ game: GameMetrics; ply?: number } | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);

  const reportRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Initialize Lenis silky smooth scroll physics
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      prevent: (node) => Boolean(node.closest('[role="dialog"], [data-lenis-prevent]')),
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const smoothScrollTo = useCallback((target: HTMLElement | string | null) => {
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -112, duration: 1.05 });
    } else if (typeof target === "string") {
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Apply theme class to <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      window.localStorage.setItem(THEME_KEY, isDark ? "obsidian" : "alabaster");
    } catch {
      /* ignore */
    }
  }, [isDark]);

  // Sync FX mode attribute on <html>
  useEffect(() => {
    document.documentElement.dataset.fx = fxMode;
    try {
      window.localStorage.setItem(FX_KEY, fxMode);
    } catch {
      /* ignore */
    }
  }, [fxMode]);

  // Engine status & cleanup
  useEffect(() => {
    const workers = defaultWorkerCount();
    if (typeof WebAssembly === "object") {
      setEngineState("ok");
      setEngineText(`Stockfish WASM · ${workers} worker${workers === 1 ? "" : "s"}`);
    } else {
      setEngineState("warn");
      setEngineText("WebAssembly unavailable");
    }
    const onHide = () => closeEnginePool();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      closeEnginePool();
    };
  }, []);

  // PWA service worker + install prompt
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => {
          /* ignore */
        });
    }
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      toast.success("KnightWatch installed. Saved reports and the engine now work offline.");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      await prompt.prompt();
    } catch {
      /* ignore */
    }
  };

  // Load ?job= query param on mount
  useEffect(() => {
    const jobId = new URLSearchParams(window.location.search).get("job");
    if (!jobId || !jobsRef.current) return;
    void (async () => {
      try {
        const loaded = await jobsRef.current!.getReport(jobId);
        if (!loaded) throw new Error("This report is not stored in this browser.");
        setReport(loaded);
        toast.success("Saved report loaded");
      } catch (err) {
        setErrorInfo({
          title: "Report unavailable",
          message: (err as Error).message || "Could not load saved report.",
        });
      }
    })();
  }, []);

  const warmEngine = useCallback(() => {
    if (warmStartedRef.current || typeof WebAssembly !== "object") return;
    warmStartedRef.current = true;
    const workers = defaultWorkerCount();
    const readyLabel = `Stockfish WASM · ${workers} worker${workers === 1 ? "" : "s"}`;
    setEngineState("loading");
    setEngineText("Loading Stockfish…");
    getEnginePool()
      .then(() => {
        setEngineState("ok");
        setEngineText(readyLabel);
      })
      .catch(() => {
        warmStartedRef.current = false;
        setEngineState("ok");
        setEngineText(readyLabel);
      });
  }, []);

  // Job polling loop
  useEffect(() => {
    if (!activeJobId) return;
    let cancelled = false;

    const tick = async () => {
      const manager = jobsRef.current;
      if (!manager || cancelled) return;
      const snap = manager.get(activeJobId);
      if (!snap) {
        setActiveJobId(null);
        setErrorInfo({
          title: "Scan interrupted",
          message: "This scan is no longer available in this tab.",
        });
        return;
      }
      setJobSnapshot(snap);

      if (snap.status === "done") {
        setActiveJobId(null);
        try {
          const loaded = await manager.getReport(snap.id);
          if (!loaded) throw new Error("The report could not be read from browser storage.");
          setReport(loaded);
          setJobSnapshot(null);
          window.requestAnimationFrame(() => {
            smoothScrollTo(reportRef.current);
          });
        } catch (err) {
          setErrorInfo({
            title: "Report could not be loaded",
            message: (err as Error).message,
          });
        }
      } else if (snap.status === "error") {
        setActiveJobId(null);
        setJobSnapshot(null);
        setErrorInfo({
          title: "Scan failed",
          message: [snap.error, snap.error_hint].filter(Boolean).join(" ") || "Unknown scan error.",
        });
      } else if (snap.status === "cancelled") {
        setActiveJobId(null);
        setJobSnapshot(null);
        toast("Scan cancelled");
      }
    };

    void tick();
    const timer = window.setInterval(() => void tick(), 650);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeJobId, smoothScrollTo]);

  const clearUrlParam = () => {
    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  const startJob = (kind: "lichess" | "chesscom" | "pgn", payload: Record<string, unknown>) => {
    clearUrlParam();
    setErrorInfo(null);
    setReport(null);
    const manager = jobsRef.current!;
    try {
      const id =
        kind === "pgn"
          ? manager.createPgnJob(payload)
          : kind === "chesscom"
            ? manager.createChessComJob(payload)
            : manager.createLichessJob(payload);
      setActiveJobId(id);
      setJobSnapshot(manager.get(id));
      window.requestAnimationFrame(() => {
        smoothScrollTo(progressRef.current);
      });
    } catch (err) {
      setErrorInfo({
        title: "Could not start scan",
        message: (err as Error).message,
      });
    }
  };

  const handleSubmitLichess = (input: LichessScanInput) => {
    if (!input.username) {
      setErrorInfo({ title: "Missing username", message: "Enter a Lichess username." });
      return;
    }
    startJob("lichess", { ...input });
  };

  const handleSubmitChessCom = (input: ChessComScanInput) => {
    if (!input.username) {
      setErrorInfo({ title: "Missing username", message: "Enter a Chess.com username." });
      return;
    }
    startJob("chesscom", { ...input });
  };

  const handleSubmitPgn = (input: PgnScanInput) => {
    if (!input.pgn) {
      setErrorInfo({ title: "Missing PGN", message: "Paste or drop a PGN first." });
      return;
    }
    startJob("pgn", { ...input });
  };

  const handleLoadDemo = async (kind: "clean" | "suspect") => {
    clearUrlParam();
    setErrorInfo(null);
    setActiveJobId(null);
    setJobSnapshot(null);
    try {
      const res = await fetch(`/demo_${kind}.json`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const loaded: Report = await res.json();
      setReport(loaded);
      toast.success(
        kind === "suspect" ? "Synthetic suspect demo loaded" : "Clean GM demo loaded",
      );
      window.requestAnimationFrame(() => {
        smoothScrollTo(reportRef.current);
      });
    } catch (err) {
      setErrorInfo({
        title: "Demo unavailable",
        message: (err as Error).message,
      });
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isReport(parsed)) {
        throw new Error("That file does not look like a KnightWatch report.");
      }
      const id = `import-${Date.now().toString(36)}`;
      await saveReport(id, parsed);
      setReport(parsed);
      window.history.replaceState(null, "", `?job=${encodeURIComponent(id)}`);
      toast.success("Report imported and saved to this browser");
    } catch (err) {
      toast.error((err as Error).message || "Could not import that file.");
    }
  };

  const handleNewScan = () => {
    clearUrlParam();
    setReport(null);
    setActiveJobId(null);
    setJobSnapshot(null);
    setErrorInfo(null);
    smoothScrollTo("#scanner-console");
  };

  const jumpToConsoleTab = (tab: ScanTab) => {
    setActiveTab(tab);
    smoothScrollTo("#scanner-console");
  };

  const scrollToSection = (id: string) => {
    smoothScrollTo(`#${id}`);
  };

  const fxPaused = Boolean(activeJobId) || fxMode === "reduced";

  return (
    <div className="relative min-h-dvh flex flex-col">
      <CurtainPreloader />
      <SiliconChessCanvas isDark={isDark} paused={fxPaused} />
      <ForensicReticle disabled={fxMode === "reduced"} />

      {/* Fixed 3% Opacity Tactile SVG Noise Overlay */}
      <div
        className="noise-overlay pointer-events-none fixed inset-0 z-50 opacity-[0.03]"
        aria-hidden="true"
      />

      <Header
        activeTab={activeTab}
        onSelectTab={jumpToConsoleTab}
        onScrollSection={scrollToSection}
        onOpenLibrary={() => setLibraryOpen(true)}
      />

      <main className="relative z-10 flex-1">
        <HeroSection
          onStartScan={() => jumpToConsoleTab("lichess")}
          onLoadDemo={(kind) => void handleLoadDemo(kind)}
        />

        <KineticMarquee />

        <BentoShowcase
          selectedDepth={depth}
          onSelectDepth={(next) => {
            setDepth(next);
            toast.success(`Scanner depth set to ${next}`);
          }}
          onSelectTab={jumpToConsoleTab}
          onLoadDemo={(kind) => void handleLoadDemo(kind)}
          fxPaused={fxPaused}
        />

        <StickyNarrative
          onStartScan={() => jumpToConsoleTab("lichess")}
          onLoadDemo={(kind) => void handleLoadDemo(kind)}
        />

        <div className="scroll-mt-28 mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6 sm:py-20 border-t border-[var(--border-soft)]">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-tech text-primary block mb-1.5">Forensic Workstation</span>
              <SplitHeading
                text="Run a player or PGN scan"
                className="text-3xl sm:text-4xl"
              />
            </div>
            <p className="font-tech text-muted-foreground">
              Public NDJSON &amp; Archive Streams · Local Stockfish WASM
            </p>
          </div>

          <ScannerConsole
            activeTab={activeTab}
            onTabChange={setActiveTab}
            depth={depth}
            onDepthChange={setDepth}
            engineText={engineText}
            engineState={engineState}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            disabled={Boolean(activeJobId)}
            onWarmEngine={warmEngine}
            onSubmitLichess={handleSubmitLichess}
            onSubmitChessCom={handleSubmitChessCom}
            onSubmitPgn={handleSubmitPgn}
            onLoadDemo={(kind) => void handleLoadDemo(kind)}
          />

          {errorInfo && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-[var(--signal-alert)]/40 bg-[var(--signal-alert)]/[0.06] px-4 py-3.5"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--signal-alert)]" />
                <div>
                  <strong className="text-sm font-semibold text-[var(--signal-alert)]">
                    {errorInfo.title}
                  </strong>
                  <p className="mt-0.5 text-xs text-muted-foreground">{errorInfo.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorInfo(null)}
                aria-label="Dismiss error"
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div ref={progressRef}>
            {activeJobId && (
              <ScanProgress
                job={jobSnapshot}
                onCancel={() => {
                  if (activeJobId) jobsRef.current?.cancel(activeJobId);
                }}
              />
            )}
          </div>

          <div ref={reportRef}>
            {report && (
              <ReportWorkspace
                report={report}
                onImportJson={(file) => void handleImportJson(file)}
                onNewScan={handleNewScan}
                onOpenGame={(game, ply) => setModalGame({ game, ply })}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-soft)]">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-3 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-sm font-bold text-foreground tracking-[-0.035em]">
              KnightWatch
            </span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/kmeawnotfound/KnightWatch"
              target="_blank"
              rel="noreferrer"
              className="hover:text-primary transition-colors"
            >
              GitHub ↗
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://lichess.org"
              target="_blank"
              rel="noreferrer"
              className="hover:text-primary transition-colors"
            >
              Lichess ↗
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.chess.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-primary transition-colors"
            >
              Chess.com ↗
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span>
              Client-side statistical screening with Stockfish 19 Lite WASM. Not affiliated with
              Lichess or Chess.com.
            </span>
            <button
              type="button"
              onClick={() => setFxMode((m) => (m === "max" ? "reduced" : "max"))}
              aria-pressed={fxMode === "reduced"}
              data-cursor="FX"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-[var(--well)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  fxMode === "max" ? "bg-primary" : "bg-muted-foreground"
                }`}
                aria-hidden="true"
              />
              {fxMode === "max" ? "FX: MAX" : "FX: REDUCED"}
            </button>
            {installPrompt && (
              <Button variant="outline" size="xs" onClick={() => void handleInstallPwa()}>
                <Download className="h-3 w-3" />
                Install offline app
              </Button>
            )}
          </div>
        </div>
      </footer>

      <GameReviewModal
        game={modalGame?.game ?? null}
        initialPly={modalGame?.ply}
        onClose={() => setModalGame(null)}
      />

      <LibraryModal
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onOpenReport={(id, loaded) => {
          setReport(loaded);
          window.history.replaceState(null, "", `?job=${encodeURIComponent(id)}`);
          toast.success("Saved report loaded");
          window.requestAnimationFrame(() => {
            smoothScrollTo(reportRef.current);
          });
        }}
      />

      <Toaster />
    </div>
  );
}

export default App;
