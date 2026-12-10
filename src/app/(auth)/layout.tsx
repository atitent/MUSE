import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { AppearanceControls } from "@/components/appearance-controls";
import { ACCENT_COOKIE, readAppearance, THEME_COOKIE } from "@/lib/theme";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const store = await cookies();
  const appearance = readAppearance(
    store.get(THEME_COOKIE)?.value,
    store.get(ACCENT_COOKIE)?.value
  );

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4 z-10">
        <AppearanceControls theme={appearance.theme} accent={appearance.accent} />
      </div>
      <Link href="/" className="mb-10">
        <Logo className="text-xl" />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
