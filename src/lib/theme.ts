export type ThemeMode = "dark" | "light";

export const ACCENTS = [
  { key: "violet", label: "Violet", dark: "#c5a3ff", light: "#6d4aff" },
  { key: "blue", label: "Blue", dark: "#9ec1ff", light: "#2f6fed" },
  { key: "teal", label: "Teal", dark: "#5fe0c8", light: "#0f9488" },
  { key: "amber", label: "Amber", dark: "#fcd48a", light: "#c2760a" },
  { key: "rose", label: "Rose", dark: "#ffa3b5", light: "#e0466b" },
] as const;

export type AccentKey = (typeof ACCENTS)[number]["key"];

export const THEME_COOKIE = "muse-theme";
export const ACCENT_COOKIE = "muse-accent";

const COOKIE_OPTS = {
  maxAge: 60 * 60 * 24 * 365,
  path: "/",
  sameSite: "lax" as const,
};

export function readAppearance(
  themeVal?: string,
  accentVal?: string
): { theme: ThemeMode; accent: AccentKey } {
  return {
    theme: themeVal === "light" ? "light" : "dark",
    accent: ACCENTS.some((a) => a.key === accentVal)
      ? (accentVal as AccentKey)
      : "violet",
  };
}

/** Classes applied to <html>: dark mode flag + accent override. */
export function appearanceClasses(theme: ThemeMode, accent: AccentKey): string {
  return [
    theme === "dark" ? "dark" : "",
    accent === "violet" ? "" : `accent-${accent}`,
  ]
    .filter(Boolean)
    .join(" ");
}

export const themeCookieOpts = COOKIE_OPTS;
