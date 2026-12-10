import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserRound } from "lucide-react";
import { getProfileByUsername, getCurrentUser } from "@/lib/queries";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BoardCard } from "@/components/board-card";
import { EmptyState } from "@/components/empty-state";
import { Logo } from "@/components/logo";
import { PageTransition } from "@/components/page-transition";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const ctx = await getProfileByUsername(decodeURIComponent(username));
  if (!ctx) return { title: "Profile" };
  const name = ctx.profile.display_name ?? ctx.profile.username;
  return {
    title: name,
    description:
      ctx.profile.bio?.trim() || `Public boards by @${ctx.profile.username} on MUSE.`,
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const ctx = await getProfileByUsername(decodeURIComponent(username));
  if (!ctx) notFound();

  const me = await getCurrentUser();
  const isSelf = !!me && me.user.id === ctx.profile.id;
  const name = ctx.profile.display_name ?? ctx.profile.username;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            {isSelf ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/settings">Edit profile</Link>
              </Button>
            ) : me ? null : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <PageTransition>
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
          <div className="flex items-center gap-5">
            <Avatar className="size-20">
              {ctx.profile.avatar_url ? (
                <AvatarImage src={ctx.profile.avatar_url} />
              ) : null}
              <AvatarFallback className="text-2xl">
                {name.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-semibold tracking-tight">
                {name}
              </h1>
              <p className="mt-1 text-sm text-faint">@{ctx.profile.username}</p>
            </div>
          </div>
          {ctx.profile.bio?.trim() && (
            <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
              {ctx.profile.bio}
            </p>
          )}

          <h2 className="mb-4 mt-10 text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Public boards
          </h2>
          {ctx.boards.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {ctx.boards.map((b) => (
                <BoardCard key={b.id} board={b} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<UserRound />}
              title="No public boards yet"
              description={
                isSelf
                  ? "Make one of your boards public to show it here."
                  : `@${ctx.profile.username} hasn't shared anything publicly yet.`
              }
            />
          )}
        </div>
      </PageTransition>
    </div>
  );
}
