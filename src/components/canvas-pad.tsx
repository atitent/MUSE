"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type CanvasPadHandle = {
  toBlob: () => Promise<Blob | null>;
  empty: () => boolean;
};

const W = 640;
const H = 400;

export function CanvasPad({
  ref,
  initialUrl,
}: {
  ref?: Ref<CanvasPadHandle>;
  initialUrl?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const strokes = useRef(0);
  const [color, setColor] = useState("#c5a3ff");
  const [size, setSize] = useState(6);

  function fill() {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    strokes.current = 0;
  }

  // shortcut: edits seed from the saved PNG; strokes merge into it (no layers, no undo)
  useEffect(() => {
    fill();
    if (!initialUrl) return;
    const img = new window.Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (c && strokes.current === 0)
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    };
    img.src = initialUrl;
  }, [initialUrl]);

  useImperativeHandle(ref, () => ({
    toBlob: () =>
      new Promise<Blob | null>((res) =>
        canvasRef.current?.toBlob(res, "image/png")
      ),
    empty: () => strokes.current === 0,
  }));

  function pos(e: ReactPointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (c.width / r.width),
      y: (e.clientY - r.top) * (c.height / r.height),
    };
  }

  function style(ctx: CanvasRenderingContext2D) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function down(e: ReactPointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    if (!c) return;
    drawing.current = true;
    c.setPointerCapture(e.pointerId);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    style(ctx);
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y); // a plain click leaves a dot
    ctx.stroke();
    strokes.current++;
  }

  function move(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function up() {
    drawing.current = false;
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="size-9 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
          aria-label="Brush color"
        />
        <input
          type="range"
          min={2}
          max={24}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          className="min-w-0 flex-1 accent-[var(--brand)]"
          aria-label="Brush size"
        />
        <span className="w-6 text-center text-xs text-faint">{size}</span>
        <Button type="button" variant="outline" size="sm" onClick={fill}>
          <Trash2 />
          Clear
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        className="aspect-[8/5] w-full cursor-crosshair touch-none rounded-xl border border-border bg-white"
      />
      <p className="text-xs text-faint">
        Draw with mouse or finger. Saving stores the picture as an image card.
      </p>
    </div>
  );
}
