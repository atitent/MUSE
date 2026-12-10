"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import { Eraser, PenLine, Redo2, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type CanvasPadHandle = {
  toBlob: () => Promise<Blob | null>;
  empty: () => boolean;
};

const W = 640;
const H = 400;

type Pt = { x: number; y: number };
type Stroke = { kind: "stroke"; pts: Pt[]; color: string; size: number; eraser: boolean };
type Op =
  | { kind: "seed"; img: HTMLImageElement }
  | { kind: "clear" }
  | Stroke
  | { kind: "image"; img: HTMLImageElement; x: number; y: number; w: number; h: number };

function drawStroke(ctx: CanvasRenderingContext2D, op: Stroke) {
  ctx.globalCompositeOperation = op.eraser ? "destination-out" : "source-over";
  ctx.strokeStyle = op.color;
  ctx.lineWidth = op.size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  op.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (op.pts.length === 1) ctx.lineTo(op.pts[0].x, op.pts[0].y); // click = dot
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}

export function CanvasPad({
  ref,
  initialUrl,
}: {
  ref?: Ref<CanvasPadHandle>;
  initialUrl?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ops = useRef<Op[]>([]);
  const redo = useRef<Op[]>([]);
  const current = useRef<Stroke | null>(null);
  const panning = useRef<{ x: number; y: number } | null>(null);
  const view = useRef({ z: 1, ox: 0, oy: 0 });
  const [tool, setTool] = useState<"brush" | "eraser">("brush");
  const [color, setColor] = useState("#c5a3ff");
  const [size, setSize] = useState(6);
  const [zoomPct, setZoomPct] = useState(100);
  const [, setTick] = useState(0); // re-render toolbar when history changes
  const bump = () => setTick((t) => t + 1);

  const render = useCallback(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const { z, ox, oy } = view.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Transparent pixels read as white via the canvas's bg-white class; the
    // eraser really removes pixels instead of painting over them.
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(z, 0, 0, z, ox, oy);
    for (const op of ops.current) {
      if (op.kind === "seed") ctx.drawImage(op.img, 0, 0, W, H);
      else if (op.kind === "clear") ctx.clearRect(-ox / z, -oy / z, W / z, H / z);
      else if (op.kind === "image") ctx.drawImage(op.img, op.x, op.y, op.w, op.h);
      else drawStroke(ctx, op);
    }
    if (current.current) drawStroke(ctx, current.current); // live stroke preview
  }, []);

  function commit(op: Op) {
    ops.current.push(op);
    redo.current = [];
    bump();
    render();
  }

  function undo() {
    if (ops.current[ops.current.length - 1]?.kind === "seed") return; // saved art is not an action
    const op = ops.current.pop();
    if (op) redo.current.push(op);
    bump();
    render();
  }

  function redoOp() {
    const op = redo.current.pop();
    if (op) ops.current.push(op);
    bump();
    render();
  }

  // Seed from the saved PNG when editing (strokes merge on top; no layers).
  useEffect(() => {
    ops.current = [];
    redo.current = [];
    current.current = null;
    view.current = { z: 1, ox: 0, oy: 0 };
    setZoomPct(100);
    if (!initialUrl) {
      render();
      bump();
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      ops.current = [{ kind: "seed", img }];
      render();
      bump();
    };
    img.src = initialUrl;
  }, [initialUrl, render]);

  useImperativeHandle(ref, () => ({
    toBlob: () =>
      new Promise<Blob | null>((res) => {
        const c = canvasRef.current;
        if (!c) return res(null);
        // Flatten onto white so erased (transparent) areas save as white.
        const out = document.createElement("canvas");
        out.width = W;
        out.height = H;
        const ctx = out.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(c, 0, 0);
        out.toBlob(res, "image/png");
      }),
    empty: () => !ops.current.some((o) => o.kind !== "seed"),
  }));

  function toWorld(clientX: number, clientY: number): Pt {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    const { z, ox, oy } = view.current;
    return {
      x: ((clientX - r.left) * (W / r.width) - ox) / z,
      y: ((clientY - r.top) * (H / r.height) - oy) / z,
    };
  }

  function down(e: ReactPointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    if (!c) return;
    c.setPointerCapture(e.pointerId);
    if (e.button === 1) {
      panning.current = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return;
    current.current = {
      kind: "stroke",
      pts: [toWorld(e.clientX, e.clientY)],
      color,
      size: tool === "eraser" ? size * 2.5 : size,
      eraser: tool === "eraser",
    };
  }

  function move(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (panning.current) {
      const c = canvasRef.current!;
      const r = c.getBoundingClientRect();
      const k = W / r.width;
      view.current.ox += (e.clientX - panning.current.x) * k;
      view.current.oy += (e.clientY - panning.current.y) * k;
      panning.current = { x: e.clientX, y: e.clientY };
      render();
      return;
    }
    if (!current.current) return;
    current.current.pts.push(toWorld(e.clientX, e.clientY));
    render();
  }

  function up() {
    panning.current = null;
    if (current.current) {
      commit(current.current);
      current.current = null;
    }
  }

  // Wheel zoom toward the cursor; native listener so preventDefault works.
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const r = c!.getBoundingClientRect();
      const sx = (e.clientX - r.left) * (W / r.width);
      const sy = (e.clientY - r.top) * (H / r.height);
      const v = view.current;
      const z = Math.min(8, Math.max(0.25, v.z * Math.exp(-e.deltaY * 0.002)));
      v.ox = sx - ((sx - v.ox) / v.z) * z;
      v.oy = sy - ((sy - v.oy) / v.z) * z;
      v.z = z;
      setZoomPct(Math.round(z * 100));
      render();
    }
    c.addEventListener("wheel", onWheel, { passive: false });
    return () => c.removeEventListener("wheel", onWheel);
  }, [render]);

  // Paste an image (Ctrl+V) anywhere while the pad is open.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const file = [...(e.clipboardData?.files ?? [])].find((f) =>
        f.type.startsWith("image/")
      );
      if (!file) return;
      e.preventDefault();
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const k = Math.min(1, (W * 0.8) / img.width, (H * 0.8) / img.height);
        const w = img.width * k;
        const h = img.height * k;
        commit({ kind: "image", img, x: (W - w) / 2, y: (H - h) / 2, w, h });
      };
      img.src = url;
    }
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toolBtn = (active: boolean) =>
    `size-9 shrink-0 rounded-lg border transition-colors ${
      active
        ? "border-brand bg-brand/15 text-brand"
        : "border-border text-muted-foreground hover:text-foreground"
    }`;

  const arrowBtn = (on: boolean) =>
    `size-9 shrink-0 rounded-lg border transition-colors ${
      on
        ? "border-border text-foreground hover:border-brand hover:text-brand"
        : "border-border/50 text-faint opacity-40"
    }`;

  const canUndo = ops.current.some((o) => o.kind !== "seed");
  const canRedo = redo.current.length > 0;

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Brush"
            aria-pressed={tool === "brush"}
            className={toolBtn(tool === "brush")}
            onClick={() => setTool("brush")}
          >
            <PenLine className="mx-auto size-4" />
          </button>
          <button
            type="button"
            aria-label="Eraser"
            aria-pressed={tool === "eraser"}
            className={toolBtn(tool === "eraser")}
            onClick={() => setTool("eraser")}
          >
            <Eraser className="mx-auto size-4" />
          </button>
          <input
            type="color"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              setTool("brush");
            }}
            className="size-9 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
            aria-label="Brush color"
            disabled={tool === "eraser"}
          />
        </div>
        <input
          type="range"
          min={2}
          max={24}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          className="min-w-24 flex-1 accent-[var(--brand)]"
          aria-label="Brush size"
        />
        <span className="w-6 text-center text-xs text-faint">{size}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Undo"
            className={arrowBtn(canUndo)}
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 className="mx-auto size-4" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            className={arrowBtn(canRedo)}
            disabled={!canRedo}
            onClick={redoOp}
          >
            <Redo2 className="mx-auto size-4" />
          </button>
        </div>
        <span className="w-10 text-center text-xs text-faint">{zoomPct}%</span>
        <Button type="button" variant="outline" size="sm" onClick={() => commit({ kind: "clear" })}>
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
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        className="aspect-[8/5] w-full cursor-crosshair touch-none rounded-xl border border-border bg-white"
      />
      <p className="text-xs text-faint">
        Brush, eraser, undo/redo. Ctrl+V pastes an image; wheel zooms, middle-drag pans.
      </p>
    </div>
  );
}
