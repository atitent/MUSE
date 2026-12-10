import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import {
  getCurrentUser,
  getSavedItems,
  getUserBoardsLite,
  getSavedIds,
} from "@/lib/queries";
import { EmptyState } from "@/components/empty-state";
import { PageTransition } from "@/components/page-transition";
import { ItemCard } from "@/components/item-card";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const ctx = await getCurrentUser();
  if (!ctx?.user || !ctx.profile) redirect("/login");
  const { profile } = ctx;

  const [items, boardsLite, savedIds] = await Promise.all([
    getSavedItems(profile.id),
    getUserBoardsLite(profile.id),
    getSavedIds(profile.id),
  ]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Saved</h1>
        <p className="mt-2 text-muted-foreground">
          Everything you kept, in one place.
        </p>

        {items.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={<Bookmark />}
              title="Nothing saved yet"
              description="Use the bookmark button on any card to keep it here."
            />
          </div>
        ) : (
          <div className="masonry-grid mt-8 columns-1 sm:columns-2 lg:columns-3 xl:columns-4">
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                canEdit={item.user_id === profile.id}
                isSaved={savedIds.has(item.id)}
                boards={boardsLite}
                userId={profile.id}
              />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
