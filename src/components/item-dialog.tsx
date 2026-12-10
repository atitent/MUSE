"use client";

import { useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Copy, ExternalLink } from "lucide-react";
import { youtubeId } from "@/lib/utils";
import type { Item } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

export function ItemDialog({
  item,
  open,
  onOpenChange,
}: {
  item: Item;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [w, h] = [
    Number(item.metadata?.width) || 1200,
    Number(item.metadata?.height) || 900,
  ];

  async function copy(value: string) {
    await navigator.clipboard.writeText(value);
    toast.success("Copied to clipboard.");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={
          item.type === "image" || item.type === "canvas"
            ? "max-w-[min(92vw,1100px)] p-3 sm:p-4"
            : "max-w-2xl"
        }
        showCloseButton
      >
        {(item.type === "image" || item.type === "canvas") && item.image_url ? (
          <div className="grid gap-3">
            <div className="relative mx-auto max-h-[78dvh] w-full overflow-hidden rounded-xl">
              <Image
                src={item.image_url}
                alt={item.title ?? "Image"}
                width={w}
                height={h}
                className="mx-auto max-h-[78dvh] w-auto object-contain"
              />
            </div>
            <ItemCaption item={item} onCopy={copy} />
          </div>
        ) : item.type === "palette" ? (
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {item.colors.map((c, i) => (
                <button
                  key={i}
                  onClick={() => copy(c)}
                  className="group rounded-xl border border-border p-3 text-left transition-colors hover:border-brand/40"
                >
                  <span className="block h-20 rounded-lg" style={{ background: c }} />
                  <span className="mt-2 block font-mono text-sm text-muted-foreground uppercase group-hover:text-foreground">
                    {c}
                  </span>
                </button>
              ))}
            </div>
            <Button variant="outline" className="justify-self-start" onClick={() => copy(item.colors.join(", "))}>
              <Copy />
              Copy all colors
            </Button>
            <ItemCaption item={item} onCopy={copy} />
          </div>
        ) : item.type === "video" && item.metadata?.is_file ? (
          <div className="grid gap-3 py-2">
            <video
              src={item.external_url ?? undefined}
              controls
              playsInline
              autoPlay
              className="max-h-[78dvh] w-full rounded-xl border border-border bg-black"
            />
            <ItemCaption item={item} onCopy={copy} />
          </div>
        ) : item.type === "video" && youtubeId(item.external_url ?? "") ? (
          <div className="grid gap-3 py-2">
            <div className="aspect-video overflow-hidden rounded-xl border border-border">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeId(item.external_url!)}`}
                title={item.title ?? "Video"}
                allow="accelerometer; encrypted-media; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <ItemCaption item={item} onCopy={copy} />
          </div>
        ) : (
          <div className="grid gap-3 py-2">
            {item.type === "note" && (
              <p className="max-h-[60dvh] overflow-y-auto text-[15px] leading-relaxed whitespace-pre-wrap">
                {item.content}
              </p>
            )}
            {item.external_url && (
              <a
                href={item.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-sm text-brand underline-offset-4 hover:underline"
              >
                {item.external_url}
              </a>
            )}
            <ItemCaption item={item} onCopy={copy} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ItemCaption({
  item,
  onCopy,
}: {
  item: Item;
  onCopy: (v: string) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        {item.title && <h3 className="font-medium">{item.title}</h3>}
        {item.description && (
          <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>
        )}
      </div>
      <div className="flex shrink-0 gap-1">
        {item.external_url && (
          <a href={item.external_url} target="_blank" rel="noopener noreferrer">
            <Button variant="ghost" size="icon" aria-label="Open link">
              <ExternalLink />
            </Button>
          </a>
        )}
        {item.image_url && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Copy image link"
            onClick={() => onCopy(item.image_url!)}
          >
            <Copy />
          </Button>
        )}
      </div>
    </div>
  );
}
