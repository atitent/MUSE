import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  Compass,
  Layers,
  Palette,
  Share2,
  StickyNote,
} from "lucide-react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { ACCENT_COOKIE, readAppearance, THEME_COOKIE } from "@/lib/theme";
import { Logo } from "@/components/logo";
import { AppearanceControls } from "@/components/appearance-controls";
import { Button } from "@/components/ui/button";
import { HeroCollage, Showcase } from "@/components/landing-motion";

export const metadata: Metadata = {
  title: "MUSE — A space for everything that inspires you.",
};

const FEATURES = [
  {
    icon: Layers,
    title: "Create visual boards",
    text: "Boards are fluid canvases — images, notes, palettes and links side by side in a masonry grid.",
  },
  {
    icon: Bookmark,
    title: "Save inspiration",
    text: "Bookmark anything you can see across MUSE. Your Saved collection keeps it one click away.",
  },
  {
    icon: StickyNote,
    title: "Organize ideas",
    text: "Think in colors and words too. Color palettes and notes live right next to your imagery.",
  },
  {
    icon: Share2,
    title: "Share collections",
    text: "Make any board public and share a link. Public boards appear in Explore for the community.",
  },
];

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  const store = await cookies();
  const appearance = readAppearance(
    store.get(THEME_COOKIE)?.value,
    store.get(ACCENT_COOKIE)?.value
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <nav className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <div className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              Product
            </a>
            <Link href="/explore" className="transition-colors hover:text-foreground">
              Explore
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <div className="mr-1 hidden sm:block">
              <AppearanceControls theme={appearance.theme} accent={appearance.accent} />
            </div>
            <Link href="/login">
              <Button variant="ghost">Login</Button>
            </Link>
            <Link href="/register">
              <Button>
                Get started
                <ArrowRight />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:py-28">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-brand" />
              Personal inspiration & moodboards
            </p>
            <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              Collect what
              <br />
              <span className="text-brand">moves you.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
              A space for everything that inspires you — images, links, notes and
              colors, arranged the way you think. Not a feed. Your collection.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register">
                <Button size="lg">
                  Start collecting
                  <ArrowRight />
                </Button>
              </Link>
              <Link href="/explore">
                <Button size="lg" variant="outline">
                  <Compass />
                  Explore inspiration
                </Button>
              </Link>
            </div>
          </div>
          <HeroCollage />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-border bg-sidebar/40">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-24">
          <h2 className="max-w-xl text-3xl font-semibold tracking-tight md:text-4xl">
            A quiet workspace for loud ideas.
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-brand/30"
              >
                <div className="grid size-10 place-items-center rounded-xl bg-elevated text-brand">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-4 font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Showcase />

      {/* CTA */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Your taste deserves a better home.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-muted-foreground">
            Free to start. Private by default. Yours forever.
          </p>
          <Link href="/register" className="mt-8 inline-block">
            <Button size="lg">
              Create your first board
              <ArrowRight />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="mt-auto border-t border-border bg-sidebar/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row">
          <Logo />
          <p className="text-sm text-faint">
            A space for everything that inspires you.
          </p>
          <div className="flex items-center gap-5 text-sm text-muted-foreground">
            <Link href="/about" className="transition-colors hover:text-foreground">
              About
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-foreground">
              Terms
            </Link>
            <Link
              href="https://github.com/atitent"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
