import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Compass, FolderOpen, Plus, Search, Sparkles, Star } from "lucide-react";
import {
  getRecentItems,
  getSavedIds,
  getUserBoards,
  getUserBoardsLite,
} from "@/lib/queries";
import { getCurrentUser } from "@/lib/queries";
import { timeAgo, isVideoUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { BoardCard } from "@/components/board-card";
import { ItemCard } from "@/components/item-card";
import { CreateBoardDialog } from "@/components/dialogs/create-board-dialog";
import { QuickCanvas } from "@/components/quick-canvas";

export const metadata: Metadata = { title: "Dashboard" };

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await getCurrentUser();
  if (!ctx?.user || !ctx.profile) redirect("/login");
  const { profile } = ctx;

  const { q } = await searchParams;
  const query = q?.trim();

  const [boards, recent, savedIds, boardsLite] = await Promise.all([
    getUserBoards(profile.id, query || undefined),
    getRecentItems(profile.id),
    getSavedIds(profile.id),
    getUserBoardsLite(profile.id),
  ]);

  const featured = boards.find((b) => b.is_public && b.cover_url) ?? boards[0];

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              {greeting()},{" "}
              <span className="text-brand">
                {profile.display_name || profile.username}
              </span>
              .
            </h1>
            <p className="mt-2 text-muted-foreground">Your space for inspiration.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <input
                name="q"
                defaultValue={query}
                placeholder="Search boards…"
                aria-label="Search boards"
                className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-brand/50"
              />
            </form>
            <CreateBoardDialog
              userId={profile.id}
              trigger={
                <Button className="shrink-0">
                  <Plus />
                  New Board
                </Button>
              }
            />
            <QuickCanvas userId={profile.id} />
          </div>
        </header>

        {query && (
          <p className="mt-6 text-sm text-muted-foreground">
            {boards.length} board{boards.length === 1 ? "" : "s"} matching “{query}”.{" "}
            <Link href="/dashboard" className="text-brand hover:underline">
              Clear
            </Link>
          </p>
        )}

        {boards.length === 0 && recent.length === 0 && !query ? (
          <div className="mt-10">
            <EmptyState
              icon={<Sparkles />}
              title="Your space is quiet"
              description="Create your first board and start collecting the things that move you."
              action={
                <CreateBoardDialog
                  userId={profile.id}
                  trigger={
                    <Button size="lg">
                      <Plus />
                      Create your first board
                    </Button>
                  }
                />
              }
            />
          </div>
        ) : (
          <>
            {featured && !query && (
              <section className="mt-10">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-medium tracking-wide text-muted-foreground uppercase">
                  <Star className="size-4 text-brand" /> Featured
                </h2>
                <Link
                  href={`/board/${featured.slug}`}
                  className="group relative block overflow-hidden rounded-2xl border border-border"
                >
                  <div className="relative h-56 sm:h-64">
                    {featured.cover_url ? (
                      isVideoUrl(featured.cover_url) ? (
                        <video
                          src={featured.cover_url}
                          muted
                          playsInline
                          preload="metadata"
                          aria-hidden
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={featured.cover_url}
                          alt={featured.title}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      )
                    ) : (
                      <div className="absolute inset-0 bg-elevated" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-6">
                      <h3 className="text-2xl font-semibold tracking-tight text-white">
                        {featured.title}
                      </h3>
                      <p className="mt-1 text-sm text-white/70">
                        {featured.items?.[0]?.count ?? 0} items · updated{" "}
                        {timeAgo(featured.updated_at)}
                      </p>
                    </div>
                  </div>
                </Link>
              </section>
            )}

            {boards.length > 0 && (
              <section className="mt-10">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-medium tracking-wide text-muted-foreground uppercase">
                  <FolderOpen className="size-4" /> Recent boards
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {boards.slice(0, 8).map((b) => (
                    <BoardCard key={b.id} board={b} />
                  ))}
                </div>
              </section>
            )}

            {recent.length > 0 && (
              <section className="mt-10">
                <h2 className="mb-3 text-sm font-medium tracking-wide text-muted-foreground uppercase">
                  Recently added
                </h2>
                <div className="masonry-grid columns-1 sm:columns-2 lg:columns-3 xl:columns-4">
                  {recent.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      boardSlug={item.boards?.slug}
                      canEdit
                      userId={profile.id}
                      isSaved={savedIds.has(item.id)}
                      boards={boardsLite}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </PageTransition>
  );
}
