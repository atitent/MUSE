import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Globe, Lock, Plus } from "lucide-react";
import {
  getBoardContext,
  getSavedIds,
  getUserBoardsLite,
} from "@/lib/queries";
import { timeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { EmptyState } from "@/components/empty-state";
import { ItemCard } from "@/components/item-card";
import { BoardMenu, ShareButton } from "@/components/board-actions";
import { AddInspirationDialog } from "@/components/dialogs/add-inspiration-dialog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await getBoardContext(slug);
  if (!ctx) return { title: "Board not found" };
  return {
    title: ctx.board.title,
    description:
      ctx.board.description ?? `A MUSE board by @${ctx.board.profiles?.username ?? "someone"}`,
  };
}

export default async function BoardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await getBoardContext(slug);
  if (!ctx) notFound();

  const { board, isOwner, items, userId } = ctx;

  // Private boards require sign-in (anonymous visitors go to login).
  if (!userId && !board.is_public) redirect("/login");

  const [boardsLite, savedIds] = await Promise.all([
    userId ? getUserBoardsLite(userId) : Promise.resolve([]),
    userId ? getSavedIds(userId) : Promise.resolve(new Set<string>()),
  ]);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link
            href={userId ? "/dashboard" : "/"}
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
          <Logo className="hidden text-base sm:flex" />
          <div className="ml-auto flex items-center gap-2">
            <ShareButton />
            {isOwner && board && userId && (
              <>
                <AddInspirationDialog
                  boardId={board.id}
                  userId={userId}
                  trigger={
                    <Button>
                      <Plus />
                      <span className="hidden sm:inline">Add inspiration</span>
                    </Button>
                  }
                />
                <BoardMenu board={board} userId={userId} />
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-24">
        <div className="py-8 md:py-12">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              {board.title}
            </h1>
            <span className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {board.is_public ? (
                <>
                  <Globe className="size-3" /> Public
                </>
              ) : (
                <>
                  <Lock className="size-3" /> Private
                </>
              )}
            </span>
          </div>
          {board.description && (
            <p className="mt-2 max-w-2xl text-muted-foreground">
              {board.description}
            </p>
          )}
          <p className="mt-3 text-sm text-faint">
            {items.length} item{items.length === 1 ? "" : "s"}
            {" · updated "}
            {timeAgo(board.updated_at)}
            {board.profiles && (
              <>
                {" · by "}
                <Link
                  href={`/u/${board.profiles.username}`}
                  className="text-muted-foreground transition-colors hover:text-brand"
                >
                  @{board.profiles.username}
                </Link>
              </>
            )}
          </p>
          {!userId && (
            <p className="mt-3 text-sm text-muted-foreground">
              <Link href="/register" className="text-brand hover:underline">
                Join MUSE
              </Link>{" "}
              to save this board's items to your own collection.
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<Plus />}
            title={isOwner ? "This board is empty" : "Nothing here yet"}
            description={
              isOwner
                ? "Add images, links, notes, palettes or videos to bring it to life."
                : "The creator hasn't added anything to this board."
            }
            action={
              isOwner && userId ? (
                <AddInspirationDialog
                  boardId={board.id}
                  userId={userId}
                  trigger={
                    <Button size="lg">
                      <Plus />
                      Add inspiration
                    </Button>
                  }
                />
              ) : undefined
            }
          />
        ) : (
          <div className="masonry-grid columns-1 sm:columns-2 lg:columns-3 xl:columns-4">
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                boardSlug={board.slug}
                currentBoardId={board.id}
                canEdit={isOwner}
                isSaved={savedIds.has(item.id)}
                boards={boardsLite}
                userId={userId ?? undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
