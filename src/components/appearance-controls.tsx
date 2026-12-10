"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { setAppearance } from "@/app/actions/theme";
import { ACCENTS, type AccentKey, type ThemeMode } from "@/lib/theme";

// Compact theme + accent picker for public pages (landing, auth screens).
// Same cookie mechanism as the Settings → Appearance section.
export function AppearanceControls({
  theme: initialTheme,
  accent: initialAccent,
}: {
  theme: ThemeMode;
  accent: AccentKey;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [accent, setAccent] = useState<AccentKey>(initialAccent);
  const [pending, startTransition] = useTransition();

  function apply(next: { theme?: ThemeMode; accent?: AccentKey }) {
    const t = next.theme ?? theme;
    const a = next.accent ?? accent;
    setTheme(t);
    setAccent(a);
    startTransition(async () => {
      // Send only the changed field: concurrent clicks on the other control
      // would otherwise write back its stale value before props refresh.
      await setAppearance(next);
      router.refresh();
    });
  }

  return (
    <div className={`flex items-center gap-2 ${pending ? "opacity-60" : ""}`}>
      <button
        type="button"
        disabled={pending}
        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        title={theme === "dark" ? "Light theme" : "Dark theme"}
        onClick={() => apply({ theme: theme === "dark" ? "light" : "dark" })}
        className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground"
      >
        {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
      <div className="flex items-center gap-1.5">
        {ACCENTS.map((a) => {
          const active = accent === a.key;
          return (
            <button
              key={a.key}
              type="button"
              disabled={pending}
              aria-label={a.label}
              aria-pressed={active}
              title={a.label}
              onClick={() => apply({ accent: a.key })}
              className={`size-5 rounded-full border border-white/15 transition-transform hover:scale-110 ${
                active ? "ring-2 ring-foreground/70 ring-offset-2 ring-offset-background" : ""
              }`}
              style={{ background: theme === "dark" ? a.dark : a.light }}
            />
          );
        })}
      </div>
    </div>
  );
}
