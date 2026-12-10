"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  ACCENT_COOKIE,
  ACCENTS,
  THEME_COOKIE,
  themeCookieOpts,
  type AccentKey,
  type ThemeMode,
} from "@/lib/theme";

export async function setAppearance(input: {
  theme?: ThemeMode;
  accent?: AccentKey;
}): Promise<{ ok: true }> {
  const store = await cookies();
  if (input.theme === "dark" || input.theme === "light") {
    store.set(THEME_COOKIE, input.theme, themeCookieOpts);
  }
  if (input.accent && ACCENTS.some((a) => a.key === input.accent)) {
    store.set(ACCENT_COOKIE, input.accent, themeCookieOpts);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
