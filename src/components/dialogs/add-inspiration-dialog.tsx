"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Globe,
  ImagePlus,
  LoaderCircle,
  Palette,
  PenTool,
  Plus,
  StickyNote,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { createItem, updateItem } from "@/app/actions/items";
import { loadImageDims, uploadImage, uploadVideo } from "@/lib/upload";
import { isHexColor, youtubeId } from "@/lib/utils";
import type { Item, ItemType } from "@/lib/types";
import { CanvasPad, type CanvasPadHandle } from "@/components/canvas-pad";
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
import { Textarea } from "@/components/ui/textarea";

const TYPE_META: { type: ItemType; label: string; icon: ReactNode }[] = [
  { type: "image", label: "Image", icon: <ImagePlus /> },
  { type: "link", label: "Link", icon: <Globe /> },
  { type: "note", label: "Note", icon: <StickyNote /> },
  { type: "palette", label: "Palette", icon: <Palette /> },
  { type: "video", label: "Video", icon: <Video /> },
  { type: "canvas", label: "Canvas", icon: <PenTool /> },
];

export function AddInspirationDialog({
  trigger,
  boardId,
  userId,
  item,
  defaultType,
  open: controlledOpen,
  onOpenChange,
}: {
  trigger?: ReactNode;
  boardId: string;
  userId: string;
  item?: Item;
  defaultType?: ItemType;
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
  const [type, setType] = useState<ItemType>(item?.type ?? defaultType ?? "image");
  // The dashboard quick-sketch entry always re-opens on the canvas tab.
  useEffect(() => {
    if (open && defaultType && !item) setType(defaultType);
  }, [open, defaultType, item]);
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");

  // image
  const fileRef = useRef<HTMLInputElement>(null);
  const padRef = useRef<CanvasPadHandle>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(item?.image_url ?? null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(
    item?.metadata?.width ? { w: Number(item.metadata.width), h: Number(item.metadata.height) } : null
  );
  const [uploading, setUploading] = useState(false);

  // link
  const [url, setUrl] = useState(
    item?.external_url ?? ""
  );
  const [thumb, setThumb] = useState("");

  // note
  const [content, setContent] = useState(item?.content ?? "");

  // video file upload
  const videoFileRef = useRef<HTMLInputElement>(null);
  const videoIsFile = Boolean(item?.metadata?.is_file);
  const [videoMode, setVideoMode] = useState<"link" | "file">(
    videoIsFile ? "file" : "link"
  );
  const [videoUrl, setVideoUrl] = useState<string | null>(
    videoIsFile ? item?.external_url ?? null : null
  );
  const [videoName, setVideoName] = useState("");
  const [videoUploading, setVideoUploading] = useState(false);

  async function pickVideo(file: File) {
    setVideoUploading(true);
    setVideoName(file.name);
    try {
      setVideoUrl(await uploadVideo(file, userId));
      toast.success("Video uploaded.");
    } catch (e) {
      setVideoName("");
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setVideoUploading(false);
    }
  }

  // palette
  const [colors, setColors] = useState<string[]>(
    item?.colors?.length ? item.colors : ["#0b0b0d", "#c5a3ff"]
  );

  async function pickImage(file: File) {
    setUploading(true);
    try {
      const [u, d] = await Promise.all([
        uploadImage("board-images", file, userId),
        loadImageDims(file),
      ]);
      setImageUrl(u);
      setDims(d);
      toast.success("Image uploaded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function save() {
    startTransition(async () => {
      const base = {
        board_id: boardId,
        type,
        title: title.trim(),
        description: description.trim(),
      };
      let input: Parameters<typeof createItem>[0];
      if (type === "image")
        input = { ...base, type, image_url: imageUrl, metadata: { width: dims?.w, height: dims?.h } };
      else if (type === "link")
        input = { ...base, type, external_url: url.trim(), image_url: thumb.trim() || null };
      else if (type === "note")
        input = { ...base, type, content };
      else if (type === "palette")
        input = { ...base, type, colors: colors.map((c) => c.toLowerCase()) };
      else if (type === "canvas") {
        let u = imageUrl;
        if (padRef.current && !padRef.current.empty()) {
          const blob = await padRef.current.toBlob();
          if (blob)
            u = await uploadImage(
              "board-images",
              new File([blob], "canvas.png", { type: "image/png" }),
              userId
            );
        }
        if (!u) {
          toast.error("Draw something first.");
          return;
        }
        input = { ...base, type, image_url: u };
      }
      else if (type === "video" && videoMode === "file") {
        if (!videoUrl) {
          toast.error("Upload a video file first.");
          return;
        }
        input = { ...base, type, external_url: videoUrl, metadata: { is_file: true } };
      } else input = { ...base, type, external_url: url.trim() };

      const res = item
        ? await updateItem(item.id, input)
        : await createItem(input);
      if (res && "error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(item ? "Item updated." : "Saved to board.");
      router.refresh();
      if (!item) {
        padRef.current?.clearDraft();
        reset();
        setOpen(false);
      }
    });
  }

  function reset() {
    setType(defaultType ?? "image");
    setTitle("");
    setDescription("");
    setImageUrl(null);
    setDims(null);
    setUrl("");
    setThumb("");
    setContent("");
    setColors(["#0b0b0d", "#c5a3ff"]);
    setVideoMode("link");
    setVideoUrl(null);
    setVideoName("");
  }

  const ytPreview = youtubeId(url);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        // An accidental click outside must not discard the draft in progress;
        // the X button, Cancel and Escape still close.
        onInteractOutside={(e) => e.preventDefault()}
        className="sm:max-w-lg max-h-[90dvh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{item ? "Edit item" : "Add inspiration"}</DialogTitle>
          <DialogDescription>
            {item
              ? "Update this piece of your collection."
              : "What kind of inspiration is this?"}
          </DialogDescription>
        </DialogHeader>

        {!item && (
          <div className="flex gap-1.5 rounded-xl bg-elevated/60 p-1.5">
            {TYPE_META.map((t) => (
              <button
                key={t.type}
                type="button"
                onClick={() => setType(t.type)}
                className={`flex flex-1 flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors ${
                  type === t.type
                    ? "bg-card text-brand shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="grid size-4.5 place-items-center [&>svg]:size-4.5">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        )}

        <motion.div
          key={type}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="grid gap-4 py-1"
        >
          {type === "image" && (
            <div className="grid gap-2">
              <Label>Image</Label>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void pickImage(f);
                  e.target.value = "";
                }}
              />
              {uploading ? (
                <div className="overflow-hidden rounded-xl bg-elevated py-6 text-center text-sm text-muted-foreground">
                  Uploading…
                  <motion.div
                    className="mx-auto mt-3 h-1 w-40 rounded-full bg-brand"
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ repeat: Infinity, duration: 1, ease: "easeInOut" }}
                  />
                </div>
              ) : imageUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-border">
                  <Image
                    src={imageUrl}
                    alt="Preview"
                    width={dims?.w ?? 800}
                    height={dims?.h ?? 600}
                    className="max-h-64 w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="absolute right-2 top-2 rounded-md bg-black/60 p-1.5 hover:text-destructive"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                  <ImagePlus />
                  Choose image
                </Button>
              )}
            </div>
          )}

          {type === "video" && (
            <div className="flex gap-1.5 rounded-xl bg-elevated/60 p-1 sm:w-fit">
              {(["link", "file"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setVideoMode(m)}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    videoMode === m
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m === "link" ? "Video link" : "Upload file"}
                </button>
              ))}
            </div>
          )}

          {(type === "link" || (type === "video" && videoMode === "link")) && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="insp-url">{type === "video" ? "Video URL" : "URL"}</Label>
                <Input
                  id="insp-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={type === "video" ? "https://youtube.com/watch?v=…" : "https://…"}
                />
                {type === "video" && ytPreview && (
                  <div className="aspect-video overflow-hidden rounded-xl border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.ytimg.com/vi/${ytPreview}/hqdefault.jpg`}
                      alt="Video preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
              {type === "link" && (
                <div className="grid gap-2">
                  <Label htmlFor="insp-thumb">Thumbnail URL (optional)</Label>
                  <Input
                    id="insp-thumb"
                    type="url"
                    value={thumb}
                    onChange={(e) => setThumb(e.target.value)}
                    placeholder="https://…/cover.jpg"
                  />
                </div>
              )}
            </>
          )}

          {type === "video" && videoMode === "file" && (
            <div className="grid gap-2">
              <Label>Video file</Label>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/ogg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void pickVideo(f);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                disabled={videoUploading}
                onClick={() => videoFileRef.current?.click()}
              >
                {videoUploading ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Video />
                )}
                {videoUploading
                  ? "Uploading…"
                  : videoUrl
                    ? "Replace video"
                    : "Choose video"}
              </Button>
              <p className="text-xs text-faint">
                {videoName || "MP4, WebM or OGG · max 50 MB"}
              </p>
              {videoUrl && !videoUploading && (
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  className="aspect-video w-full rounded-xl border border-border bg-black"
                />
              )}
            </div>
          )}

          {type === "note" && (
            <div className="grid gap-2">
              <Label htmlFor="insp-content">Note</Label>
              <Textarea
                id="insp-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write something worth remembering…"
                rows={6}
                maxLength={5000}
              />
            </div>
          )}

          {type === "canvas" && (
            <CanvasPad
              ref={padRef}
              initialUrl={imageUrl}
              draftKey={item ? null : `muse-canvas-draft:${boardId}`}
            />
          )}

          {type === "palette" && (
            <div className="grid gap-2">
              <Label>Colors</Label>
              <div className="grid gap-2">
                {colors.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={isHexColor(c) ? c : "#000000"}
                      onChange={(e) =>
                        setColors(colors.map((x, j) => (j === i ? e.target.value : x)))
                      }
                      className="size-9 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                      aria-label={`Color ${i + 1}`}
                    />
                    <Input
                      value={c}
                      onChange={(e) =>
                        setColors(colors.map((x, j) => (j === i ? e.target.value : x)))
                      }
                      className="font-mono"
                      maxLength={7}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={colors.length <= 2}
                      onClick={() => setColors(colors.filter((_, j) => j !== i))}
                      aria-label="Remove color"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
              <div
                className="mt-1 flex h-10 overflow-hidden rounded-lg"
                aria-hidden
              >
                {colors.filter(isHexColor).map((c, i) => (
                  <div key={i} className="flex-1" style={{ background: c }} />
                ))}
              </div>
              {colors.length < 10 && (
                <Button type="button" variant="outline" onClick={() => setColors([...colors, "#ffffff"])}>
                  <Plus />
                  Add color
                </Button>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="insp-title">Title (optional)</Label>
              <Input
                id="insp-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="insp-desc">Description (optional)</Label>
              <Input
                id="insp-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
              />
            </div>
          </div>
        </motion.div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={pending || uploading}>
            {pending ? <LoaderCircle className="animate-spin" /> : null}
            {item ? "Save" : "Add to board"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
