export function CornerMarks({ className = "" }: { className?: string }) {
  const base =
    "pointer-events-none select-none absolute font-mono text-[11px] leading-none text-muted-foreground/45 z-20";
  return (
    <>
      <span aria-hidden="true" className={`${base} top-2.5 left-2.5 ${className}`}>
        +
      </span>
      <span aria-hidden="true" className={`${base} top-2.5 right-2.5 ${className}`}>
        +
      </span>
      <span aria-hidden="true" className={`${base} bottom-2.5 left-2.5 ${className}`}>
        +
      </span>
      <span aria-hidden="true" className={`${base} bottom-2.5 right-2.5 ${className}`}>
        +
      </span>
    </>
  );
}
