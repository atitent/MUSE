import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FolderOpen, Plus } from "lucide-react";
import { getCurrentUser, getUserBoards, getUserBoardsLite, getSavedIds } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { BoardCard } from "@/components/board-card";
import { CreateBoardDialog } from "@/components/dialogs/create-board-dialog";

export const metadata: Metadata = { title: "My Boards" };

export default async function BoardsPage() {
  const ctx = await getCurrentUser();
  if (!ctx?.user || !ctx.profile) redirect("/login");

  const boards = await getUserBoards(ctx.profile.id);

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">My Boards</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {boards.length} collection{boards.length === 1 ? "" : "s"}.
            </p>
          </div>
          {boards.length > 0 && (
            <CreateBoardDialog
              userId={ctx.profile.id}
              trigger={
                <Button>
                  <Plus />
                  New Board
                </Button>
              }
            />
          )}
        </header>

        {boards.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={<FolderOpen />}
              title="No boards yet"
              description="Every collection starts with a single save."
              action={
                <CreateBoardDialog
                  userId={ctx.profile.id}
                  trigger={
                    <Button size="lg">
                      <Plus />
                      Create board
                    </Button>
                  }
                />
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boards.map((b) => (
              <BoardCard key={b.id} board={b} />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
