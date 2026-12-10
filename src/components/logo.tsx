export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex items-center gap-2 text-lg font-semibold tracking-tight ${className}`}
    >
      <span className="grid size-6 place-items-center rounded-md bg-brand text-primary-foreground text-xs font-bold">
        M
      </span>
      MUSE
      <span className="size-1.5 rounded-full bg-brand" />
    </span>
  );
}
