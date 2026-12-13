import { FolderArchive } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MagneticButton } from "./MagneticButton";

export type ScanTab = "lichess" | "chesscom" | "pgn" | "demo";

interface HeaderProps {
  activeTab: ScanTab;
  onSelectTab: (tab: ScanTab) => void;
  onScrollSection: (id: string) => void;
  onOpenLibrary: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  onScrollSection,
  onOpenLibrary,
}: HeaderProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-3 sm:px-4">
      <div className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center justify-between gap-4 sm:gap-8 rounded-full border border-border bg-card/80 px-4 sm:px-5 py-2 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        {/* Zone 1: Single clean text wordmark */}
        <a
          href="./"
          className="font-display text-base sm:text-lg font-extrabold tracking-[-0.035em] text-foreground whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
        >
          KnightWatch
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => onScrollSection("scanner-console")}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Scanner
          </button>
          <button
            type="button"
            onClick={() => onScrollSection("bento-showcase")}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Architecture
          </button>
          <button
            type="button"
            onClick={() => onScrollSection("sticky-narrative")}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Methodology
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("demo")}
            className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "demo"
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Demos
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <MagneticButton radius={8}>
          <Button
            size="xs"
            onClick={onOpenLibrary}
            className="rounded-full px-3.5 whitespace-nowrap shrink-0"
          >
            <FolderArchive className="h-3.5 w-3.5" />
            Saved reports
          </Button>
        </MagneticButton>
      </div>
    </header>
  );
}
