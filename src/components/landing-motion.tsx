"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Palette } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: "easeOut" as const },
  }),
};

export function HeroCollage() {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true }}
      className="grid grid-cols-3 gap-3"
      aria-hidden
    >
      <motion.div variants={fadeUp} custom={0} className="col-span-2">
        <Image
          src="https://picsum.photos/seed/muse-architecture/800/1000"
          alt=""
          width={800}
          height={1000}
          className="h-auto w-full rounded-2xl border border-border object-cover"
        />
      </motion.div>
      <div className="grid gap-3">
        <motion.div variants={fadeUp} custom={1}>
          <Image
            src="https://picsum.photos/seed/muse-light/600/600"
            alt=""
            width={600}
            height={600}
            className="h-auto w-full rounded-2xl border border-border object-cover"
          />
        </motion.div>
        <motion.div
          variants={fadeUp}
          custom={2}
          className="rounded-2xl border border-border bg-card p-4"
        >
          <p className="text-xs text-muted-foreground">
            “Restriction is the mother of style.”
          </p>
        </motion.div>
      </div>
      <motion.div
        variants={fadeUp}
        custom={3}
        className="col-span-2 flex items-center gap-3 rounded-2xl border border-border bg-card p-4"
      >
        <Palette className="size-5 shrink-0 text-brand" />
        <div className="flex flex-1 gap-1.5">
          {["#c5a3ff", "#0b0b0d", "#f5f5f5", "#202025", "#92929b"].map((c) => (
            <span
              key={c}
              className="h-12 flex-1 rounded-lg border border-white/10"
              style={{ background: c }}
            />
          ))}
        </div>
      </motion.div>
      <motion.div variants={fadeUp} custom={4}>
        <Image
          src="https://picsum.photos/seed/muse-texture/600/800"
          alt=""
          width={600}
          height={800}
          className="h-full w-full rounded-2xl border border-border object-cover"
        />
      </motion.div>
    </motion.div>
  );
}

const SHOWCASE = [
  { seed: "muse-concrete", w: 900, h: 1200, label: "Brutalist concrete", meta: "Architecture · 24 items" },
  { seed: "muse-atelier", w: 900, h: 700, label: "Slow mornings", meta: "Interior · 18 items" },
  { seed: "muse-editorial", w: 900, h: 1100, label: "Editorial 90s", meta: "Fashion · 42 items" },
  { seed: "muse-gradient", w: 900, h: 650, label: "Interface in violet", meta: "UI/UX · 31 items" },
];

export function Showcase() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-20 md:py-24">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Made to look good.
          </h2>
          <p className="hidden text-sm text-muted-foreground sm:block">
            Example collections
          </p>
        </div>
        <div className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-4 [&>*]:mb-4">
          {SHOWCASE.map((s, i) => (
            <motion.figure
              key={s.seed}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: (i % 4) * 0.06, ease: "easeOut" }}
              className="break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card"
            >
              <Image
                src={`https://picsum.photos/seed/${s.seed}/${s.w}/${s.h}`}
                alt={s.label}
                width={s.w}
                height={s.h}
                className="w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
              <figcaption className="p-4">
                <p className="font-medium">{s.label}</p>
                <p className="mt-0.5 text-xs text-faint">{s.meta}</p>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
