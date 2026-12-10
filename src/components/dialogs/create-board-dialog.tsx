"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Image from "next/image";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { createBoard, updateBoard } from "@/app/actions/boards";
import { uploadImage } from "@/lib/upload";
import { CATEGORIES, type Board } from "@/lib/types";
import { isVideoUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export function CreateBoardDialog({
  trigger,
  board,
  userId,
  open: controlledOpen,
  onOpenChange,
}: {
  trigger?: ReactNode;
  board?: Board;
  userId: string;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  function setOpen(v: boolean) {
    setInternalOpen(v);
    onOpenChange?.(v);
  }
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(board?.title ?? "");
  const [description, setDescription] = useState(board?.description ?? "");
  const [category, setCategory] = useState(board?.category ?? "Other");
  const [isPublic, setIsPublic] = useState(board?.is_public ?? false);
  const [coverUrl, setCoverUrl] = useState<string | null>(board?.cover_url ?? null);

  async function pickCover(file: File) {
    setUploading(true);
    try {
      setCoverUrl(await uploadImage("board-images", file, userId));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    if (!title.trim()) {
      toast.error("Give the board a title.");
      return;
    }
    startTransition(async () => {
      const payload = { title, description, category, is_public: isPublic, cover_url: coverUrl };
      const res = board
        ? await updateBoard(board.id, payload)
        : await createBoard(payload);
      if (res && "error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(board ? "Board updated." : "Board created.");
      setOpen(false);
      router.refresh();
      if (res && "slug" in res && res.slug) router.push(`/board/${res.slug}`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{board ? "Board settings" : "New board"}</DialogTitle>
          <DialogDescription>
            {board
              ? "Update how this board looks and behaves."
              : "Boards are collections of inspiration."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="board-title">Title</Label>
            <Input
              id="board-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Brutalist concrete"
              maxLength={120}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="board-desc">Description</Label>
            <Textarea
              id="board-desc"
              value={description ?? ""}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
              rows={2}
              maxLength={500}
            />
          </div>
          <div className="grid gap-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Cover image</Label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void pickCover(f);
                e.target.value = "";
              }}
            />
            {coverUrl ? (
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border">
                {isVideoUrl(coverUrl) ? (
                  <video src={coverUrl} controls playsInline className="absolute inset-0 size-full object-cover" />
                ) : (
                  <Image src={coverUrl} alt="Cover" fill className="object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => setCoverUrl(null)}
                  className="absolute right-2 top-2 rounded-md bg-black/60 px-2 py-1 text-xs hover:text-destructive"
                >
                  Remove
                </button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <ImagePlus />
                )}
                {uploading ? "Uploading…" : "Upload cover"}
              </Button>
            )}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
            <div>
              <Label htmlFor="board-public">Public</Label>
              <p className="text-xs text-muted-foreground">
                Anyone with the link can view. Appears in Explore.
              </p>
            </div>
            <Switch id="board-public" checked={isPublic} onCheckedChange={setIsPublic} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={pending || uploading}>
            {pending ? <LoaderCircle className="animate-spin" /> : null}
            {board ? "Save changes" : "Create board"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
