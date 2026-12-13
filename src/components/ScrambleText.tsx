import { useCallback, useEffect, useRef, useState } from "react";

const GLYPHS = "0123456789ABCDEF#$%/@*";

interface ScrambleTextProps {
  text: string;
  className?: string;
  scrambleOnMount?: boolean;
  scrambleOnHover?: boolean;
  durationMs?: number;
}

/**
 * Fast 250ms cryptographic scramble reveal on mount and/or hover.
 */
export function ScrambleText({
  text,
  className = "",
  scrambleOnMount = true,
  scrambleOnHover = false,
  durationMs = 250,
}: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef(0);

  const runScramble = useCallback(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.fx === "reduced"
    ) {
      setDisplay(text);
      return;
    }

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    const start = performance.now();

    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const lockedCount = Math.floor(progress * text.length);

      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " " || ch === "·" || ch === "." || i < lockedCount) {
          out += ch;
        } else {
          out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
      }
      setDisplay(out);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(frame);
      } else {
        setDisplay(text);
      }
    };

    rafRef.current = window.requestAnimationFrame(frame);
  }, [text, durationMs]);

  useEffect(() => {
    if (scrambleOnMount) runScramble();
    else setDisplay(text);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [text, scrambleOnMount, runScramble]);

  return (
    <span
      className={className}
      onMouseEnter={scrambleOnHover ? runScramble : undefined}
    >
      {display}
    </span>
  );
}
