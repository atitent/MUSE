import Link from "next/link";
import Image from "next/image";
import { Globe, Lock } from "lucide-react";
import { timeAgo, isVideoUrl } from "@/lib/utils";
import type { BoardWithMeta } from "@/lib/queries";

export function BoardCard({
  board,
  showCreator = false,
}: {
  board: BoardWithMeta;
  showCreator?: boolean;
}) {
  const count = board.items?.[0]?.count ?? 0;

  return (
    <Link
      href={`/board/${board.slug}`}
      className="group block overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/40"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        {board.cover_url ? (
          isVideoUrl(board.cover_url) ? (
            <video
              src={board.cover_url}
              muted
              playsInline
              preload="metadata"
              aria-hidden
              className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <Image
              src={board.cover_url}
              alt={board.title}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )
        ) : (
          <div className="grid h-full place-items-center bg-elevated">
            <span className="text-4xl font-semibold text-faint select-none">
              {board.title.slice(0, 1).toUpperCase()}
            </span>
          </div>
        )}
        <span className="absolute right-2 top-2 rounded-md bg-black/55 px-2 py-1 text-[11px] text-white/90 backdrop-blur-sm">
          {board.is_public ? (
            <span className="flex items-center gap-1">
              <Globe className="size-3" /> Public
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <Lock className="size-3" /> Private
            </span>
          )}
        </span>
      </div>
      <div className="p-4">
        <h3 className="truncate font-medium">{board.title}</h3>
        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <span>{count} item{count === 1 ? "" : "s"}</span>
          <span className="text-faint">·</span>
          <span>{timeAgo(board.updated_at)}</span>
          {showCreator && board.profiles && (
            <>
              <span className="text-faint">·</span>
              <span className="truncate">@{board.profiles.username}</span>
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
