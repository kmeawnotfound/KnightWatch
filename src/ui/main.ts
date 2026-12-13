import "../styles.css";

import { byId, $$ } from "./dom";
import { disposeEngine, initEngineStatus, warmEngine } from "./engine-status";
import { els } from "./els";
import { compareSelected, closeLibrary, openLibrary } from "./library";
import { closeModal, redrawEvalChart, resetBoard, setBoardIndex, toggleBoardFlip, undoBoard } from "./modal";
import { cancelJob, newScan } from "./progress";
import { renderGames } from "./games";
import { initPwa } from "./pwa";
import { redrawReportCharts } from "./report";
import { loadDemo, loadJobReport, setTab, submitChessCom, submitPgn, submitScan, syncTabIndicator } from "./scan";
import { exportCsv, exportHtml, exportJson, importJson } from "./share";
import { initShaderBackground } from "./shader-bg";
import { state } from "./state";
import { initThemes } from "./themes";
import { gameMoves } from "./view-types";

function bindEvents(): void {
  byId("tab-lichess").addEventListener("click", () => setTab("lichess"));
  byId("tab-chesscom").addEventListener("click", () => setTab("chesscom"));
  byId("tab-pgn").addEventListener("click", () => setTab("pgn"));
  byId("tab-demo").addEventListener("click", () => setTab("demo"));

  $$<HTMLButtonElement>("[data-jump-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = (btn.dataset.jumpTab || "lichess") as "lichess" | "chesscom" | "pgn" | "demo";
      setTab(target);
      byId("scanner-console").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  byId("hero-start-scan").addEventListener("click", () => {
    setTab("lichess");
    byId("scanner-console").scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => byId<HTMLInputElement>("username").focus(), 220);
  });
  byId("hero-demo-clean").addEventListener("click", () => void loadDemo("clean"));
  byId("hero-demo-suspect").addEventListener("click", () => void loadDemo("suspect"));

  $$<HTMLButtonElement>("[data-fill-input]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inputId = btn.dataset.fillInput;
      const value = btn.dataset.fillValue;
      if (!inputId || !value) return;
      const input = byId<HTMLInputElement>(inputId);
      input.value = value;
      input.focus();
      warmEngine();
    });
  });

  els.scanForm.addEventListener("submit", submitScan);
  els.ccForm.addEventListener("submit", submitChessCom);
  els.pgnForm.addEventListener("submit", submitPgn);
  els.scanForm.addEventListener("focusin", warmEngine, { once: true });
  els.ccForm.addEventListener("focusin", warmEngine, { once: true });
  els.pgnForm.addEventListener("focusin", warmEngine, { once: true });

  byId("error-close").addEventListener("click", () => {
    els.errorBanner.classList.add("hidden");
  });
  els.cancelJob.addEventListener("click", () => void cancelJob());
  byId("new-scan").addEventListener("click", newScan);

  byId("export-json").addEventListener("click", exportJson);
  byId("export-csv").addEventListener("click", exportCsv);
  byId("export-html").addEventListener("click", exportHtml);

  const importButton = byId<HTMLButtonElement>("import-json");
  const importFile = byId<HTMLInputElement>("import-file");
  importButton.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", () => {
    const file = importFile.files?.[0];
    if (file) void importJson(file);
    importFile.value = "";
  });

  byId("demo-clean").addEventListener("click", () => void loadDemo("clean"));
  byId("demo-suspect").addEventListener("click", () => void loadDemo("suspect"));

  byId("filter-search").addEventListener("input", (event) => {
    state.filters.search = (event.target as HTMLInputElement).value.trim().toLowerCase();
    renderGames();
  });
  byId("filter-result").addEventListener("change", (event) => {
    state.filters.result = (event.target as HTMLSelectElement).value;
    renderGames();
  });
  byId("filter-color").addEventListener("change", (event) => {
    state.filters.color = (event.target as HTMLSelectElement).value;
    renderGames();
  });
  byId("filter-speed").addEventListener("change", (event) => {
    state.filters.speed = (event.target as HTMLSelectElement).value;
    renderGames();
  });

  $$<HTMLTableCellElement>(".games-table th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort || "suspicion";
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
      } else {
        state.sortKey = key;
        state.sortDir = "desc";
      }
      $$(".games-table th").forEach((node) => node.classList.remove("sorted", "asc"));
      th.classList.add("sorted");
      if (state.sortDir === "asc") th.classList.add("asc");
      renderGames();
    });
  });

  byId("modal-close").addEventListener("click", dismissGameModal);
  $$("[data-close]").forEach((node) => node.addEventListener("click", dismissGameModal));

  byId("board-first").addEventListener("click", () => setBoardIndex(0));
  byId("board-prev").addEventListener("click", () => setBoardIndex(state.boardIndex - 1));
  byId("board-next").addEventListener("click", () => setBoardIndex(state.boardIndex + 1));
  byId("board-last").addEventListener("click", () => {
    if (state.selectedGame) setBoardIndex(gameMoves(state.selectedGame).length);
  });
  byId("board-flip").addEventListener("click", toggleBoardFlip);
  byId("board-undo").addEventListener("click", undoBoard);
  byId("board-reset").addEventListener("click", resetBoard);

  byId("open-library").addEventListener("click", () => void openLibrary());
  byId("library-close").addEventListener("click", () => {
    closeLibrary();
    restorePageCharts();
  });
  $$("[data-library-close]").forEach((node) =>
    node.addEventListener("click", () => {
      closeLibrary();
      restorePageCharts();
    }),
  );
  byId("library-compare").addEventListener("click", () => void compareSelected());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
      closeLibrary();
      restorePageCharts();
      return;
    }
    if (!state.selectedGame) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setBoardIndex(state.boardIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setBoardIndex(state.boardIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setBoardIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setBoardIndex(gameMoves(state.selectedGame).length);
    }
  });
}

/**
 * Modal overlays hide the page scrollbar, which slightly widens the background
 * report. Redraw once the overlay is gone so chart viewBoxes match again.
 */
function restorePageCharts(): void {
  window.requestAnimationFrame(() => redrawReportCharts());
}

function dismissGameModal(): void {
  closeModal();
  restorePageCharts();
}

function initSpotlight(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let raf = 0;
  let lastX = 0;
  let lastY = 0;
  document.addEventListener(
    "pointermove",
    (event) => {
      lastX = event.clientX;
      lastY = event.clientY;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const target = (document.elementFromPoint(lastX, lastY) as HTMLElement | null)?.closest<HTMLElement>(
          ".panel, .demo-card",
        );
        if (!target) return;
        const rect = target.getBoundingClientRect();
        target.style.setProperty("--mx", `${lastX - rect.left}px`);
        target.style.setProperty("--my", `${lastY - rect.top}px`);
      });
    },
    { passive: true },
  );
}

function init(): void {
  initShaderBackground();
  initThemes();
  initSpotlight();
  bindEvents();
  syncTabIndicator();
  initEngineStatus();
  initPwa();
  window.addEventListener("pagehide", disposeEngine);

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    syncTabIndicator();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      redrawReportCharts();
      redrawEvalChart();
    }, 180);
  });

  const jobId = new URLSearchParams(window.location.search).get("job");
  if (jobId) void loadJobReport(jobId);
}

init();
