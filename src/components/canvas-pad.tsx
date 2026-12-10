"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Eraser,
  PenLine,
  Redo2,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type CanvasPadHandle = {
  toBlob: () => Promise<Blob | null>;
  empty: () => boolean;
  clearDraft: () => void;
};

const W = 640;
const H = 400;
const HANDLE = 9; // selection handle half-size, canvas px

type Pt = { x: number; y: number };
type Stroke = { kind: "stroke"; pts: Pt[]; color: string; size: number; eraser: boolean };
type TextOp = { kind: "text"; id: number; x: number; y: number; w: number; h: number; text: string; color: string; size: number; font?: string };
type ImageOp = { kind: "image"; id: number; img: HTMLImageElement; x: number; y: number; w: number; h: number };
type SeedOp = { kind: "seed"; img: HTMLImageElement };
type DraftOp = { kind: "draft"; img: HTMLImageElement };
type ClearOp = { kind: "clear" };
type Op = SeedOp | DraftOp | ClearOp | Stroke | TextOp | ImageOp;
type ObjOp = TextOp | ImageOp; // selectable / movable / restackable objects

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

// Word-wrapped text, centered both axes inside its box (clipped; the editor
// textarea mirrors this centering).
function drawText(ctx: CanvasRenderingContext2D, op: TextOp) {
  if (!op.text) return;
  const fs = Math.round(op.size * 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(op.x, op.y, op.w, op.h);
  ctx.clip();
  ctx.font = `${fs}px ${op.font ?? '"Geist", system-ui, sans-serif'}`;
  ctx.fillStyle = op.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lh = fs * 1.25;
  const lines: string[] = [];
  for (const raw of op.text.split("\n")) {
    let cur = "";
    for (const word of raw.split(/\s+/).filter(Boolean)) {
      const test = cur ? `${cur} ${word}` : word;
      if (cur && ctx.measureText(test).width > op.w - 8) {
        lines.push(cur);
        cur = word;
      } else cur = test;
    }
    lines.push(cur);
  }
  const cx = op.x + op.w / 2;
  let ly = op.y + (op.h - lines.length * lh) / 2 + lh / 2;
  for (const line of lines) {
    ctx.fillText(line, cx, ly);
    ly += lh;
  }
  ctx.restore();
}

let nextId = 1;

const isObj = (o: Op): o is ObjOp => o.kind === "image" || o.kind === "text";
function overlaps(a: ObjOp, b: ObjOp) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

const FAMS = [
  { label: "Sans", font: '"Geist", system-ui, sans-serif' },
  { label: "Serif", font: "Georgia, serif" },
  { label: "Mono", font: 'ui-monospace, "Courier New", monospace' },
  { label: "Script", font: '"Segoe Print", "Bradley Hand", cursive' },
];

type Drag =
  | { mode: "move"; op: ObjOp; last: Pt }
  | { mode: "resize"; op: ObjOp; edge: string; start: { x: number; y: number; w: number; h: number }; origin: Pt }
  | { mode: "area"; origin: Pt }
  | null;

export function CanvasPad({
  ref,
  initialUrl,
  draftKey,
}: {
  ref?: Ref<CanvasPadHandle>;
  initialUrl?: string | null;
  draftKey?: string | null;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const colorRef = useRef<HTMLInputElement>(null);
  const strokeRef = useRef<HTMLCanvasElement>(null); // top, transparent (ink)
  const imageRef = useRef<HTMLCanvasElement>(null); // bottom (image + text objects)
  const ops = useRef<Op[]>([]);
  const hist = useRef<Op[][]>([]); // snapshot-based undo of every action
  const fut = useRef<Op[][]>([]);
  const current = useRef<Stroke | null>(null);
  const area = useRef<{ a: Pt; b: Pt } | null>(null);
  const panning = useRef<Pt | null>(null);
  const drag = useRef<Drag>(null);
  const moved = useRef(false);
  const clickedOn = useRef<ObjOp | null>(null);
  const [selId, setSelId] = useState<number | null>(null);
  const selRef = useRef<number | null>(null);
  selRef.current = selId;
  const [editing, setEditing] = useState<number | null>(null);
  const editingRef = useRef<number | null>(null);
  editingRef.current = editing;
  const [editText, setEditText] = useState("");
  const [menu, setMenu] = useState<{ id: number; x: number; y: number } | null>(null);
  const [wrapW, setWrapW] = useState(0);
  const view = useRef({ z: 1, ox: 0, oy: 0 });
  const [tool, setTool] = useState<"brush" | "eraser" | "text">("brush");
  const [color, setColor] = useState("#c5a3ff");
  const [size, setSize] = useState(6);
  const [zoomPct, setZoomPct] = useState(100);
  const [, setTick] = useState(0); // re-render toolbar/overlay when refs change
  const bump = () => setTick((t) => t + 1);

  const render = useCallback(() => {
    const top = strokeRef.current;
    const bot = imageRef.current;
    const sctx = top?.getContext("2d");
    const ictx = bot?.getContext("2d");
    if (!top || !bot || !sctx || !ictx) return;
    const { z, ox, oy } = view.current;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, W, H);
    ictx.setTransform(1, 0, 0, 1, 0, 0);
    ictx.clearRect(0, 0, W, H);
    for (const op of ops.current) {
      if (op.kind === "seed" || op.kind === "draft") {
        const ctx = op.kind === "draft" ? sctx : ictx; // restored drafts stay erasable
        ctx.setTransform(z, 0, 0, z, ox, oy);
        ctx.drawImage(op.img, 0, 0, W, H);
      } else if (op.kind === "image") {
        ictx.setTransform(z, 0, 0, z, ox, oy);
        ictx.drawImage(op.img, op.x, op.y, op.w, op.h);
      } else if (op.kind === "text") {
        if (op.id === editingRef.current) continue; // textarea shows it live
        ictx.setTransform(z, 0, 0, z, ox, oy);
        drawText(ictx, op);
      } else if (op.kind === "clear") {
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.clearRect(0, 0, W, H);
        ictx.setTransform(1, 0, 0, 1, 0, 0);
        ictx.clearRect(0, 0, W, H);
      } else {
        sctx.setTransform(z, 0, 0, z, ox, oy);
        drawStroke(sctx, op);
      }
    }
    if (current.current) {
      sctx.setTransform(z, 0, 0, z, ox, oy);
      drawStroke(sctx, current.current);
    }
    // Selection / area chrome (never part of exports — see snapshot()).
    sctx.setTransform(z, 0, 0, z, ox, oy);
    sctx.globalCompositeOperation = "source-over";
    if (area.current) {
      const { a, b } = area.current;
      sctx.strokeStyle = "#3b82f6";
      sctx.lineWidth = 1.5 / z;
      sctx.setLineDash([5 / z, 4 / z]);
      sctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      sctx.setLineDash([]);
    }
    const sel = ops.current.find((o): o is ObjOp => (o.kind === "image" || o.kind === "text") && o.id === selRef.current);
    if (sel && sel.id !== editingRef.current) {
      sctx.strokeStyle = "#3b82f6";
      sctx.lineWidth = 2 / z;
      sctx.setLineDash([6 / z, 4 / z]);
      sctx.strokeRect(sel.x, sel.y, sel.w, sel.h);
      sctx.setLineDash([]);
      sctx.fillStyle = "#ffffff";
      const hs = HANDLE / z;
      for (const [p] of handlePoints(sel)) {
        sctx.fillRect(p.x - hs / 2, p.y - hs / 2, hs, hs);
        sctx.strokeRect(p.x - hs / 2, p.y - hs / 2, hs, hs);
      }
    }
  }, []);

  function handlePoints(op: ObjOp): [Pt, string][] {
    const { x, y, w, h } = op;
    return [
      [{ x, y }, "nw"],
      [{ x: x + w, y }, "ne"],
      [{ x: x + w, y: y + h }, "se"],
      [{ x, y: y + h }, "sw"],
    ];
  }

  function pushHistory() {
    hist.current.push(ops.current);
    if (hist.current.length > 80) hist.current.shift(); // shortcut: capped history
    fut.current = [];
  }

  function change(next: Op[], keepSel = true) {
    pushHistory();
    ops.current = next;
    if (!keepSel) setSelId(null);
    bump();
    render();
    persistDraft();
  }

  function commit(op: Op) {
    pushHistory();
    ops.current = [...ops.current, op];
    bump();
    render();
    persistDraft();
  }

  function undo() {
    const prev = hist.current.pop();
    if (!prev) return;
    fut.current.push(ops.current);
    ops.current = prev;
    setEditing(null);
    setSelId(null);
    setMenu(null);
    bump();
    render();
    persistDraft();
  }

  function redoOp() {
    const next = fut.current.pop();
    if (!next) return;
    hist.current.push(ops.current);
    ops.current = next;
    bump();
    render();
    persistDraft();
  }

  function selectedOp(): ObjOp | null {
    return (
      ops.current.find(
        (o): o is ObjOp => (o.kind === "image" || o.kind === "text") && o.id === selRef.current
      ) ?? null
    );
  }

  // Layer arrows move an object past the ones it visually overlaps; objects
  // that don't overlap anything share a layer, so one press = one visual step.
  function zmove(dir: 1 | -1) {
    const sel = selectedOp();
    if (!sel) return;
    const objs = ops.current.filter(isObj);
    const over = objs.filter((o) => o !== sel && overlaps(sel, o));
    if (!over.length) return;
    const myZ = objs.indexOf(sel);
    const anchor = dir === 1 ? over[over.length - 1] : over[0];
    const anchorZ = objs.indexOf(anchor);
    if ((dir === 1 && myZ > anchorZ) || (dir === -1 && myZ < anchorZ)) return;
    const next = ops.current.filter((o) => o !== sel);
    const at = next.indexOf(anchor);
    next.splice(dir === 1 ? at + 1 : at, 0, sel);
    change(next);
  }

  function deleteSel() {
    const sel = selectedOp();
    if (!sel) return;
    if (editingRef.current === sel.id) setEditing(null);
    setSelId(null);
    change(ops.current.filter((o) => o !== sel));
  }

  // Composite the two layers onto white for export (erased areas become white).
  // Selection and area chrome live on the ink layer — hidden while exporting.
  function snapshot(): HTMLCanvasElement | null {
    const top = strokeRef.current;
    const bot = imageRef.current;
    if (!top || !bot) return null;
    const hadSel = selRef.current;
    selRef.current = null;
    const hadArea = area.current;
    area.current = null;
    render();
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(bot, 0, 0);
    ctx.drawImage(top, 0, 0);
    selRef.current = hadSel;
    area.current = hadArea;
    render();
    return out;
  }

  // Draft = full ordered op list: strokes serialize as data (erasable),
  // image/text objects as live objects (images as PNGs with their rects),
  // so selection, typing and layering all survive close/reopen.
  const draftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function imgDataURL(op: ImageOp | DraftOp): string {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(op.kind === "image" ? op.w : W));
    c.height = Math.max(1, Math.round(op.kind === "image" ? op.h : H));
    c.getContext("2d")!.drawImage(op.img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  }
  function persistDraft() {
    if (!draftKey) return;
    const im: string[] = [];
    const s = ops.current.flatMap((o): unknown[] => {
      if (o.kind === "stroke") return [{ k: "s", pts: o.pts, color: o.color, size: o.size, eraser: o.eraser }];
      if (o.kind === "text") return [{ k: "t", x: o.x, y: o.y, w: o.w, h: o.h, text: o.text, color: o.color, size: o.size, font: o.font }];
      if (o.kind === "clear") return [{ k: "c" }];
      if (o.kind === "image" || o.kind === "draft") {
        im.push(imgDataURL(o));
        return o.kind === "image"
          ? [{ k: "i", r: im.length - 1, x: o.x, y: o.y, w: o.w, h: o.h }]
          : [{ k: "d", r: im.length - 1 }];
      }
      return [];
    });
    const data = JSON.stringify({ v: 2, im, s });
    clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, data);
      } catch {
        // shortcut: quota fail drops the draft, not the drawing.
      }
    }, 400);
  }

  // Seed from the saved PNG (editing) or restore the draft with full history
  // semantics: strokes/text/images are all live, reorderable objects again.
  useEffect(() => {
    ops.current = [];
    hist.current = [];
    fut.current = [];
    current.current = null;
    drag.current = null;
    setSelId(null);
    setEditing(null);
    view.current = { z: 1, ox: 0, oy: 0 };
    setZoomPct(100);
    const finish = (loaded: Op[]) => {
      ops.current = loaded;
      render();
      bump();
    };
    const load = (src: string) =>
      new Promise<HTMLImageElement>((res) => {
        const img = new window.Image();
        img.onload = () => res(img);
        img.src = src;
      });
    if (initialUrl) {
      // A saved item's picture stays on the image layer: not erasable, not an action.
      void load(initialUrl).then((img) => finish([{ kind: "seed", img }]));
      return;
    }
    const raw = draftKey ? localStorage.getItem(draftKey) : null;
    if (!raw) {
      finish([]);
      return;
    }
    if (raw.startsWith("data:")) {
      // shortcut: pre-structured drafts restore flat; only ancient drafts.
      void load(raw).then((img) => finish([{ kind: "draft", img }]));
      return;
    }
    let parsed: { im: string[]; s: { k: string; r?: number; [key: string]: unknown }[] };
    try {
      parsed = JSON.parse(raw);
    } catch {
      finish([]);
      return;
    }
    void Promise.all((parsed.im ?? []).map(load)).then((imgs) => {
      const loaded: Op[] = [];
      for (const o of parsed.s ?? []) {
        if (o.k === "s")
          loaded.push({ ...(o as unknown as Omit<Stroke, "kind">), kind: "stroke" });
        else if (o.k === "t")
          loaded.push({ ...(o as unknown as Omit<TextOp, "id" | "kind">), kind: "text", id: nextId++ } as TextOp);
        else if (o.k === "c") loaded.push({ kind: "clear" });
        else if ((o.k === "i" || o.k === "d") && o.r !== undefined && imgs[o.r]) {
          loaded.push(
            o.k === "i"
              ? { kind: "image", id: nextId++, img: imgs[o.r], x: o.x as number, y: o.y as number, w: o.w as number, h: o.h as number }
              : { kind: "draft", img: imgs[o.r] }
          );
        }
      }
      finish(loaded);
    });
  }, [initialUrl, draftKey, render]);

  useEffect(() => () => clearTimeout(draftTimer.current), []);

  // CSS px per canvas px for the textarea overlay.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWrapW(el.clientWidth));
    ro.observe(el);
    setWrapW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (editing !== null) taRef.current?.focus();
  }, [editing]);

  // Auto-grow the editor so the flex wrapper can keep it vertically centered,
  // matching how committed text renders (centered both axes).
  useEffect(() => {
    const ta = taRef.current;
    if (!ta || editing === null) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [editText, editing]);

  useImperativeHandle(
    ref,
    () => ({
      toBlob: () =>
        new Promise<Blob | null>((res) => {
          if (editingRef.current !== null) finishEdit();
          const out = snapshot();
          if (!out) return res(null);
          out.toBlob(res, "image/png");
        }),
      empty: () => ops.current.length === 0,
      clearDraft: () => {
        if (draftKey) localStorage.removeItem(draftKey);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draftKey, editing]
  );

  function startEdit(op: TextOp) {
    setSelId(op.id);
    setEditing(op.id);
    setEditText(op.text);
  }

  // Typing updates the object in place (creation was one undo step).
  function finishEdit() {
    const id = editingRef.current;
    if (id === null) return;
    const op = ops.current.find((o): o is TextOp => o.kind === "text" && o.id === id);
    setEditing(null);
    editingRef.current = null; // render() below must include the finished box
    if (!op) return;
    if (!editText.trim() && !op.text) {
      ops.current = ops.current.filter((o) => o !== op); // abandoned box
    } else {
      const copy = { ...op, text: editText };
      ops.current = ops.current.map((o) => (o === op ? copy : o));
    }
    bump();
    render();
    persistDraft();
  }

  // Right-click a text box: menu to recolor / restyle it (history pushed once
  // when the menu opens; live tweaks below it are one undo step).
  function onCtxMenu(e: ReactMouseEvent<HTMLCanvasElement>) {
    e.preventDefault();
    finishEdit();
    const o = objAt(toWorld(e.clientX, e.clientY));
    if (o && o.kind === "text") {
      const r = wrapRef.current!.getBoundingClientRect();
      pushHistory();
      setSelId(o.id);
      setMenu({
        id: o.id,
        x: Math.min(e.clientX - r.left, r.width - 190),
        y: Math.min(e.clientY - r.top, r.height - 130),
      });
      render();
    } else setMenu(null);
  }

  function editObj(id: number, patch: Partial<TextOp>) {
    ops.current = ops.current.map((o) => (o.kind === "text" && o.id === id ? { ...o, ...patch } : o));
    bump();
    render();
    persistDraft();
  }

  function toWorld(clientX: number, clientY: number): Pt {
    const c = strokeRef.current!;
    const r = c.getBoundingClientRect();
    const { z, ox, oy } = view.current;
    return {
      x: ((clientX - r.left) * (W / r.width) - ox) / z,
      y: ((clientY - r.top) * (H / r.height) - oy) / z,
    };
  }

  function toCanvas(clientX: number, clientY: number): Pt {
    const c = strokeRef.current!;
    const r = c.getBoundingClientRect();
    return { x: (clientX - r.left) * (W / r.width), y: (clientY - r.top) * (H / r.height) };
  }

  // Topmost selectable object (image or text) at a world point.
  function objAt(pt: Pt): ObjOp | null {
    for (let i = ops.current.length - 1; i >= 0; i--) {
      const o = ops.current[i];
      if ((o.kind === "image" || o.kind === "text") && pt.x >= o.x && pt.x <= o.x + o.w && pt.y >= o.y && pt.y <= o.y + o.h)
        return o;
    }
    return null;
  }

  function down(e: ReactPointerEvent<HTMLCanvasElement>) {
    const c = strokeRef.current;
    if (!c) return;
    c.setPointerCapture(e.pointerId);
    setMenu(null);
    if (e.button === 1) {
      panning.current = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return;
    if (editing !== null) finishEdit();
    moved.current = false;
    const { z, ox, oy } = view.current;
    const cv = toCanvas(e.clientX, e.clientY);
    const pt = toWorld(e.clientX, e.clientY);
    if (tool === "text") {
      drag.current = { mode: "area", origin: pt };
      area.current = { a: pt, b: pt };
      return;
    }
    // 1) resize handles of the selected object
    const sel = selectedOp();
    if (sel) {
      for (const [p, edge] of handlePoints(sel)) {
        const hx = p.x * z + ox;
        const hy = p.y * z + oy;
        if (Math.abs(cv.x - hx) <= HANDLE && Math.abs(cv.y - hy) <= HANDLE) {
          const copy = { ...sel };
          ops.current = ops.current.map((o) => (o === sel ? copy : o));
          setSelId(copy.id);
          pushHistory();
          drag.current = { mode: "resize", op: copy, edge, start: { ...copy }, origin: pt };
          return;
        }
      }
      // 2) drag inside selection = move
      if (pt.x >= sel.x && pt.x <= sel.x + sel.w && pt.y >= sel.y && pt.y <= sel.y + sel.h) {
        const copy = { ...sel };
        ops.current = ops.current.map((o) => (o === sel ? copy : o));
        setSelId(copy.id);
        pushHistory();
        drag.current = { mode: "move", op: copy, last: pt };
        return;
      }
    }
    clickedOn.current = objAt(pt);
    current.current = {
      kind: "stroke",
      pts: [pt],
      color,
      size: tool === "eraser" ? size * 2.5 : size,
      eraser: tool === "eraser",
    };
  }

  function move(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (panning.current) {
      const c = strokeRef.current!;
      const r = c.getBoundingClientRect();
      const k = W / r.width;
      view.current.ox += (e.clientX - panning.current.x) * k;
      view.current.oy += (e.clientY - panning.current.y) * k;
      panning.current = { x: e.clientX, y: e.clientY };
      render();
      bump(); // keep the textarea overlay aligned while panning
      return;
    }
    const d = drag.current;
    if (d) {
      const pt = toWorld(e.clientX, e.clientY);
      if (d.mode === "area") {
        moved.current = true;
        if (area.current) area.current.b = pt;
        render();
        return;
      }
      if (d.mode === "move") {
        moved.current = true;
        d.op.x += pt.x - d.last.x;
        d.op.y += pt.y - d.last.y;
        d.last = pt;
      } else {
        moved.current = true;
        const dx = pt.x - d.origin.x;
        const dy = pt.y - d.origin.y;
        const s = d.start;
        let { x, y } = s;
        let w = s.w;
        let h = s.h;
        if (d.edge.includes("e")) w = Math.max(24, s.w + dx);
        if (d.edge.includes("w")) {
          w = Math.max(24, s.w - dx);
          x = s.x + s.w - w;
        }
        if (d.edge.includes("s")) h = Math.max(24, s.h + dy);
        if (d.edge.includes("n")) {
          h = Math.max(24, s.h - dy);
          y = s.y + s.h - h;
        }
        d.op.x = x;
        d.op.y = y;
        d.op.w = w;
        d.op.h = h;
      }
      render();
      return;
    }
    if (!current.current) return;
    const pt = toWorld(e.clientX, e.clientY);
    const first = current.current.pts[0];
    if (Math.hypot(pt.x - first.x, pt.y - first.y) > 4) moved.current = true;
    current.current.pts.push(pt);
    render();
  }

  function up() {
    panning.current = null;
    const d = drag.current;
    drag.current = null;
    if (d?.mode === "area") {
      const a = area.current;
      area.current = null;
      if (!a) return;
      const box = {
        x: Math.min(a.a.x, a.b.x),
        y: Math.min(a.a.y, a.b.y),
        w: Math.abs(a.b.x - a.a.x),
        h: Math.abs(a.b.y - a.a.y),
      };
      if (box.w < 24 || box.h < 24) {
        bump();
        render();
        return; // tiny drag = mistake, no box
      }
      const op: TextOp = { kind: "text", id: nextId++, ...box, text: "", color: "#000000", size };
      commit(op);
      startEdit(op); // type straight away
      return;
    }
    if (d) {
      if (moved.current) persistDraft();
      bump();
      return;
    }
    if (current.current) {
      const stroke = current.current;
      current.current = null;
      if (!moved.current && clickedOn.current) {
        // a still click on an object selects it instead of dotting it
        if (clickedOn.current.id === selRef.current) setSelId(null);
        else setSelId(clickedOn.current.id);
        render();
      } else {
        setSelId(null); // any new ink deselects the object
        commit(stroke);
      }
      clickedOn.current = null;
    }
  }

  function dblClick(e: ReactMouseEvent<HTMLCanvasElement>) {
    const obj = objAt(toWorld(e.clientX, e.clientY));
    if (obj && obj.kind === "text") startEdit(obj);
  }

  // Wheel zoom toward the cursor; native listener so preventDefault works.
  useEffect(() => {
    const c = strokeRef.current;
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
        const op: ImageOp = {
          kind: "image",
          id: nextId++,
          img,
          x: (W - w) / 2,
          y: (H - h) / 2,
          w,
          h,
        };
        commit(op);
        setSelId(op.id);
        render();
      };
      img.src = url;
    }
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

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

  const canUndo = hist.current.length > 0;
  const canRedo = fut.current.length > 0;
  const selOp = selectedOp();
  let canUp = false;
  let canDown = false;
  if (selOp) {
    const objs = ops.current.filter(isObj);
    const over = objs.filter((o) => o !== selOp && overlaps(selOp, o));
    if (over.length) {
      const myZ = objs.indexOf(selOp);
      canUp = objs.indexOf(over[over.length - 1]) > myZ;
      canDown = objs.indexOf(over[0]) < myZ;
    }
  }
  const editOp = editing !== null ? ops.current.find((o): o is TextOp => o.kind === "text" && o.id === editing) : undefined;
  const menuOp = menu ? ops.current.find((o): o is TextOp => o.kind === "text" && o.id === menu.id) : undefined;

  // textarea overlay geometry: world → CSS px through the current view
  const { z, ox, oy } = view.current;
  const k = wrapW ? (z * wrapW) / W : 0;

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Brush"
            aria-pressed={tool === "brush"}
            className={`${toolBtn(tool === "brush")} relative`}
            onClick={() => {
              setTool("brush");
              colorRef.current?.click(); // left-click the pen = pick the color
            }}
          >
            <PenLine className="mx-auto size-4" />
            <span
              className="absolute bottom-1 right-1 size-2 rounded-full border border-white/60"
              style={{ background: color }}
            />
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
          <button
            type="button"
            aria-label="Text"
            aria-pressed={tool === "text"}
            className={toolBtn(tool === "text")}
            onClick={() => setTool("text")}
          >
            <Type className="mx-auto size-4" />
          </button>
          <input
            ref={colorRef}
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="sr-only"
            tabIndex={-1}
            aria-label="Brush color"
          />
        </div>
        <input
          type="range"
          min={2}
          max={24}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          className="min-w-24 flex-1 accent-[var(--brand)]"
          aria-label="Brush and text size"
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
        {selOp && (
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Move layer up" className={arrowBtn(canUp)} disabled={!canUp} onClick={() => zmove(1)}>
              <ArrowUpToLine className="mx-auto size-4" />
            </button>
            <button type="button" aria-label="Move layer down" className={arrowBtn(canDown)} disabled={!canDown} onClick={() => zmove(-1)}>
              <ArrowDownToLine className="mx-auto size-4" />
            </button>
            <button type="button" aria-label="Delete selected" className={toolBtn(false)} onClick={deleteSel}>
              <Trash2 className="mx-auto size-4" />
            </button>
          </div>
        )}
        <span className="w-10 text-center text-xs text-faint">{zoomPct}%</span>
      </div>
      <div ref={wrapRef} className="relative aspect-[8/5] w-full select-none overflow-hidden rounded-xl border border-border bg-white">
        {/* Bottom layer: image and text objects (eraser cannot reach these). */}
        <canvas ref={imageRef} width={W} height={H} aria-hidden className="absolute inset-0 h-full w-full" />
        {/* Top layer: brush/eraser strokes, transparent so objects show through. */}
        <canvas
          ref={strokeRef}
          width={W}
          height={H}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onDoubleClick={dblClick}
          onContextMenu={onCtxMenu}
          className={`absolute inset-0 h-full w-full touch-none ${tool === "text" ? "cursor-text" : "cursor-crosshair"}`}
        />
        {editOp && k > 0 && (
          <div
            style={{
              position: "absolute",
              left: (editOp.x * z + ox) * k / z,
              top: (editOp.y * z + oy) * k / z,
              width: editOp.w * k,
              height: editOp.h * k,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <textarea
              ref={taRef}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onBlur={finishEdit}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  finishEdit();
                }
              }}
              spellCheck={false}
              style={{
                width: "100%",
                fontSize: editOp.size * 4 * k,
                lineHeight: 1.25,
                textAlign: "center",
                color: editOp.color,
                background: "transparent",
                border: "none",
                outline: "none",
                resize: "none",
                overflow: "hidden",
                padding: 0,
                fontFamily: editOp.font ?? '"Geist", system-ui, sans-serif',
              }}
              aria-label="Text content"
            />
          </div>
        )}
        {menu && menuOp && (
          <div
            className="absolute z-10 grid w-44 gap-2 rounded-xl border border-border bg-elevated p-3 text-xs shadow-xl"
            style={{ left: menu.x, top: menu.y }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Text style</span>
              <button type="button" aria-label="Close style menu" onClick={() => setMenu(null)}>
                <X className="size-3.5" />
              </button>
            </div>
            <label className="flex items-center justify-between gap-2">
              Color
              <input
                type="color"
                value={menuOp.color}
                onChange={(e) => editObj(menu.id, { color: e.target.value })}
                className="size-7 cursor-pointer rounded border border-border bg-transparent p-0.5"
                aria-label="Text color"
              />
            </label>
            <label className="grid gap-1">
              Size ({Math.round(menuOp.size * 4)}px)
              <input
                type="range"
                min={2}
                max={48}
                value={menuOp.size}
                onChange={(e) => editObj(menu.id, { size: Number(e.target.value) })}
                className="accent-[var(--brand)]"
                aria-label="Text size"
              />
            </label>
            <div className="grid gap-1">
              {FAMS.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => editObj(menu.id, { font: f.font })}
                  className={`rounded-lg border px-2 py-1 text-left ${
                    (menuOp.font ?? FAMS[0].font) === f.font
                      ? "border-brand bg-brand/15 text-brand"
                      : "border-border hover:text-foreground"
                  }`}
                  style={{ fontFamily: f.font }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {/* Clear lives under the canvas so it never shifts with the toolbar. */}
      <div className="flex">
        <Button type="button" variant="outline" size="sm" className="mx-auto" onClick={() => commit({ kind: "clear" })}>
          <Trash2 />
          Clear
        </Button>
      </div>
      <p className="text-xs text-faint">
        Brush (left-click it to pick the color), eraser (ink only), Text: drag a box and type.
        Click an object to move, resize (corner handles) or restack it; clicks outside deselect, and
        the layer arrows only light up when the move changes something visually. Double-click text to
        edit, right-click to change its color, size, font. Wheel zooms, middle-drag pans,
        Ctrl+V pastes an image. Your work is kept even if you close the panel.
      </p>
    </div>
  );
}
