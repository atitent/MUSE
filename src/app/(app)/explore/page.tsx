import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Compass, Search } from "lucide-react";
import { getPublicBoards, searchProfiles } from "@/lib/queries";
import { getCurrentUser } from "@/lib/queries";
import { CATEGORIES } from "@/lib/types";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { BoardCard } from "@/components/board-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const ctx = await getCurrentUser();
  if (!ctx?.user) redirect("/login");

  const sp = await searchParams;
  const q = sp.q?.trim();
  const category = sp.category;

  const boards = await getPublicBoards({ q, category });
  const people = q ? await searchProfiles(q) : [];

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          <span className="mr-2 inline-flex size-9 -translate-y-0.5 items-center justify-center rounded-xl bg-elevated text-brand">
            <Compass className="size-5" />
          </span>
          Explore
        </h1>
        <p className="mt-2 text-muted-foreground">
          Public boards shared by the MUSE community.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <form className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search boards or people…"
              aria-label="Search public boards or people"
              className="w-64 rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-brand/50"
            />
            {category && <input type="hidden" name="category" value={category} />}
          </form>
          <div className="flex flex-wrap gap-1.5">
            <Chip label="All" active={!category} q={q} />
            {CATEGORIES.map((c) => (
              <Chip key={c} label={c} active={category === c} q={q} />
            ))}
          </div>
        </div>

        {people.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
              People
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {people.map((p) => (
                <Link
                  key={p.id}
                  href={`/u/${p.username}`}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 transition-colors hover:border-brand/40"
                >
                  <Avatar className="size-11">
                    {p.avatar_url && <AvatarImage src={p.avatar_url} />}
                    <AvatarFallback>{p.username.slice(0, 1).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {p.display_name ?? p.username}
                    </p>
                    <p className="truncate text-xs text-faint">@{p.username}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {boards.length === 0 && people.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={<Compass />}
              title="Nothing here yet"
              description={
                q || category
                  ? "No public boards match your search. Try different words or another category."
                  : "No one has shared a board yet. Make yours public and be the first."
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boards.map((b) => (
              <BoardCard key={b.id} board={b} showCreator />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}

function Chip({
  label,
  active,
  q,
}: {
  label: string;
  active: boolean;
  q?: string;
}) {
  const href = {
    pathname: "/explore",
    query: { ...(q ? { q } : {}), ...(label === "All" ? {} : { category: label }) },
  };
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
        active
          ? "border-brand/40 bg-brand/10 text-brand"
          : "border-border text-muted-foreground hover:border-brand/30 hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}
