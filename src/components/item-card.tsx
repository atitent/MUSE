"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Bookmark,
  BookmarkCheck,
  Copy,
  ExternalLink,
  FolderInput,
  Globe,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import { copyItem, deleteItem, toggleSaved } from "@/app/actions/items";
import { youtubeId } from "@/lib/utils";
import type { Board, Item } from "@/lib/types";
import type { ItemWithBoard } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ItemDialog } from "@/components/item-dialog";
import { AddInspirationDialog } from "@/components/dialogs/add-inspiration-dialog";

type LiteBoard = Pick<Board, "id" | "title" | "slug">;

export function ItemCard({
  item,
  boardSlug,
  canEdit,
  isSaved,
  boards,
  currentBoardId,
  userId,
}: {
  item: ItemWithBoard;
  boardSlug?: string;
  canEdit: boolean;
  isSaved: boolean;
  boards: LiteBoard[];
  currentBoardId?: string;
  userId?: string;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(isSaved);
  const [preview, setPreview] = useState(false);
  const [edit, setEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const slug = boardSlug ?? item.boards?.slug ?? "";
  const openable = !!slug && (item.boards?.is_public || item.user_id === userId);

  async function onSave() {
    const res = await toggleSaved(item.id);
    if (res && "error" in res && res.error) return toast.error(res.error);
    if (res && "saved" in res && res.saved !== undefined) {
      setSaved(!!res.saved);
      toast(res.saved ? "Saved." : "Removed from saved.");
      router.refresh();
    }
  }

  async function onCopyTo(boardId: string) {
    const res = await copyItem(item.id, boardId);
    if (res && "error" in res && res.error) toast.error(res.error);
    else toast.success("Copied to board.");
    router.refresh();
  }

  async function onDelete() {
    const res = await deleteItem(item.id);
    if (res && "error" in res && res.error) toast.error(res.error);
    else toast.success("Item deleted.");
    router.refresh();
  }

  async function onCopyLink() {
    const text =
      item.external_url ??
      item.image_url ??
      (slug ? `${location.origin}/board/${slug}` : item.content ?? "");
    await navigator.clipboard.writeText(text);
    toast.success("Link copied.");
  }

  const actions = (
    <div className="absolute right-2 top-2 z-10 flex gap-0.5 rounded-lg bg-black/55 p-0.5 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
      {userId && (
        <IconButton label={saved ? "Unsave" : "Save"} onClick={onSave}>
          {saved ? <BookmarkCheck className="text-brand" /> : <Bookmark />}
        </IconButton>
      )}
      {userId && boards.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label="Copy to board">
              <FolderInput />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Copy to board</DropdownMenuLabel>
            {boards
              .filter((b) => b.id !== (currentBoardId ?? item.board_id))
              .map((b) => (
                <DropdownMenuItem key={b.id} onClick={() => onCopyTo(b.id)}>
                  {b.title}
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <IconButton label="Copy link" onClick={onCopyLink}>
        <Copy />
      </IconButton>
      {canEdit && userId && (
        <IconButton label="Edit" onClick={() => setEdit(true)}>
          <Pencil />
        </IconButton>
      )}
      {canEdit && userId && (
        <IconButton label="Delete" onClick={() => setConfirmDelete(true)}>
          <Trash2 />
        </IconButton>
      )}
    </div>
  );

  const editDialog =
    edit && userId ? (
      <AddInspirationDialog
        boardId={item.board_id}
        userId={userId}
        item={item}
        open={edit}
        onOpenChange={setEdit}
      />
    ) : null;

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="group relative"
      >
        {actions}
        {(item.type === "image" || item.type === "canvas") && item.image_url ? (
          <button
            type="button"
            onClick={() => setPreview(true)}
            className="block w-full overflow-hidden rounded-xl border border-border bg-card"
          >
            <Image
              src={item.image_url}
              alt={item.title ?? "Saved image"}
              width={Number(item.metadata?.width) || 800}
              height={Number(item.metadata?.height) || 600}
              loading="lazy"
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className="w-full transition-transform duration-300 group-hover:scale-[1.02]"
            />
            {(item.title || item.description) && (
              <span className="block px-3 py-2.5 text-left">
                {item.title && (
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                )}
                {item.description && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.description}
                  </span>
                )}
              </span>
            )}
          </button>
        ) : item.type === "note" ? (
          <button
            type="button"
            onClick={() => setPreview(true)}
            className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-brand/30"
          >
            {item.title && <p className="mb-1.5 font-medium">{item.title}</p>}
            <p className="line-clamp-8 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {item.content}
            </p>
          </button>
        ) : item.type === "palette" ? (
          <div className="rounded-xl border border-border bg-card p-4">
            {item.title && <p className="mb-3 font-medium">{item.title}</p>}
            <div className="grid gap-2">
              {item.colors.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(c);
                    toast.success(`${c} copied.`);
                  }}
                  className="flex items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-elevated"
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-md border border-white/10"
                    style={{ background: c }}
                  />
                  <span className="font-mono text-xs uppercase text-muted-foreground">
                    {c}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : item.type === "video" && item.metadata?.is_file ? (
          <button
            onClick={() => setPreview(true)}
            className="block w-full overflow-hidden rounded-xl border border-border bg-card text-left"
          >
            <div className="relative aspect-video">
              <video
                src={item.external_url ?? undefined}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                <span className="grid size-12 place-items-center rounded-full bg-brand text-primary-foreground">
                  <Play className="size-5 translate-x-px" />
                </span>
              </span>
            </div>
            {item.title && (
              <p className="truncate px-3 py-2.5 text-sm font-medium">{item.title}</p>
            )}
          </button>
        ) : item.type === "video" ? (
          <a
            href={item.external_url ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="relative aspect-video">
              {youtubeId(item.external_url ?? "") ? (
                <Image
                  src={`https://i.ytimg.com/vi/${youtubeId(item.external_url!)}/hqdefault.jpg`}
                  alt={item.title ?? "Video"}
                  width={480}
                  height={360}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full w-full place-items-center bg-elevated">
                  <Play className="size-8 text-muted-foreground" />
                </div>
              )}
              <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                <span className="grid size-12 place-items-center rounded-full bg-brand text-primary-foreground">
                  <Play className="size-5 translate-x-px" />
                </span>
              </span>
            </div>
            {item.title && (
              <p className="truncate px-3 py-2.5 text-sm font-medium">{item.title}</p>
            )}
          </a>
        ) : (
          <a
            href={item.external_url ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-brand/30"
          >
            {item.image_url && (
              <Image
                src={item.image_url}
                alt=""
                width={640}
                height={360}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
            )}
            <div className="p-4">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Globe className="size-3.5 shrink-0" />
                {hostOf(item.external_url)}
                <ExternalLink className="ml-auto size-3.5" />
              </span>
              <p className="mt-1.5 font-medium leading-snug line-clamp-2">
                {item.title || hostOf(item.external_url)}
              </p>
              {item.description && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
          </a>
        )}
      </motion.article>

      <ItemDialog item={item} open={preview} onOpenChange={setPreview} />
      {editDialog}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete item?</DialogTitle>
            <DialogDescription>
              This permanently removes it from the board{openable ? "" : " (and your saved items)"}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onDelete}>
              <Trash2 />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-7 place-items-center rounded-md text-white/80 transition-colors hover:bg-white/15 hover:text-white [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}

function hostOf(url?: string | null): string {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : "";
  } catch {
    return url ?? "";
  }
}
