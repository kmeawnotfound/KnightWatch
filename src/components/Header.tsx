import { motion, useScroll, useSpring } from "motion/react";
import { FolderArchive } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MagneticButton } from "./MagneticButton";
import { ScrambleText } from "./ScrambleText";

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
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <>
      {/* 1px fixed top acid-lime scroll-progress hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[1px] origin-left bg-primary"
      />

      {/* Top gradient scrim preventing scrolled content from colliding with floating pill */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-28 bg-gradient-to-b from-[#f5f5f7] via-[#f5f5f7]/80 to-transparent dark:from-[#070809] dark:via-[#070809]/80 dark:to-transparent"
      />

      <header className="pointer-events-none fixed inset-x-0 top-4 z-[45] flex justify-center px-3 sm:px-4">
        <div className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center justify-between gap-4 sm:gap-8 rounded-full border border-black/10 dark:border-white/[0.11] bg-white/92 dark:bg-[#0B0B0F]/92 px-4 sm:px-5 py-2 backdrop-blur-2xl shadow-[0_14px_44px_rgba(0,0,0,0.5)]">
          {/* Zone 1: Single clean text wordmark in display font */}
          <a
            href="./"
            data-cursor="HOME"
            className="font-display text-base sm:text-lg font-extrabold tracking-[-0.04em] text-foreground whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
          >
            KnightWatch
          </a>

          {/* Zone 2: 4 concise single-line navigation links with cipher hover scramble */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            <button
              type="button"
              data-cursor="SCAN"
              onClick={() => onScrollSection("scanner-console")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScrambleText text="Scanner" scrambleOnMount={false} scrambleOnHover />
            </button>
            <button
              type="button"
              data-cursor="PROBE"
              onClick={() => onScrollSection("bento-showcase")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScrambleText text="Architecture" scrambleOnMount={false} scrambleOnHover />
            </button>
            <button
              type="button"
              data-cursor="INSPECT"
              onClick={() => onScrollSection("sticky-narrative")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScrambleText text="Methodology" scrambleOnMount={false} scrambleOnHover />
            </button>
            <button
              type="button"
              data-cursor="DIFF"
              onClick={() => onSelectTab("demo")}
              className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "demo"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ScrambleText text="Demos" scrambleOnMount={false} scrambleOnHover />
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <MagneticButton radius={24} cursorLabel="OPEN">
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
    </>
  );
}
