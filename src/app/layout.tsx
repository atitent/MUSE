import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import {
  ACCENT_COOKIE,
  appearanceClasses,
  readAppearance,
  THEME_COOKIE,
} from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "MUSE — A space for everything that inspires you.",
    template: "%s · MUSE",
  },
  description:
    "MUSE is a personal visual inspiration platform. Collect images, links, notes and palettes into beautiful boards.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const store = await cookies();
  const { theme, accent } = readAppearance(
    store.get(THEME_COOKIE)?.value,
    store.get(ACCENT_COOKIE)?.value
  );
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased ${appearanceClasses(theme, accent)}`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Toaster position="bottom-right" theme={theme} />
      </body>
    </html>
  );
}
