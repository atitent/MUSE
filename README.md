# MUSE

**A space for everything that inspires you.**

A personal visual inspiration platform: create Boards and fill them with images,
links, notes, color palettes and videos. Think Pinterest × Are.na.

Built with Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4,
shadcn/ui, Framer Motion and Supabase (Auth + PostgreSQL + Storage + RLS).

---

## Features

- Email/password auth (register, login, logout, password reset) via Supabase Auth,
  server-side sessions (`@supabase/ssr`) and route protection in `src/proxy.ts`.
- Dashboard with greeting, board search, featured board, recent boards,
  recently added inspiration.
- Full Board CRUD: title, description, category, cover image, public/private,
  unique URL slugs, delete confirmation.
- Item CRUD for 6 content types (image upload to Supabase Storage, link, note,
  color palette with copy-hex, video links *and* uploaded video files
  — MP4/WebM/OGG up to 50 MB, played inline on the board — plus a freehand
  drawing canvas: brush/eraser layers, text boxes and pasted images as selectable/movable/resizable/restackable objects, undo/redo, Ctrl+V image paste, wheel zoom, auto-saved drafts - saved as an image card).
- Dashboard **Sketch** button: one click opens a drawing canvas on an auto-created private "Sketchboard" (created once, reused after), so quick sketches need no board-picking; the first canvas auto-becomes that board's cover.
- Sign in with Google (enable the provider under Supabase Auth → Third-party;
  the button hides automatically while the provider is off).
- Search people in Explore and browse their public profiles at `/u/username`.
- Auto board cover: when no cover is uploaded, the first image or video added
  becomes the board's cover (YouTube thumbnail for video links).
- Light & dark themes plus 5 selectable accent colors (Violet, Blue, Teal,
  Amber, Rose) in Settings → Appearance — also available logged-out on the
  landing and auth pages.
- Masonry moodboard view with full-screen image preview, edit/delete,
  copy-to-board, share, "save to another board".
- Explore page for public boards (search + category filters, creator shown).
- Saved collection (bookmark any item from any public board).
- Profile settings: display name, unique username, bio, avatar upload,
  password change.
- Responsive (fixed sidebar → mobile drawer), animated with Framer Motion,
  `prefers-reduced-motion` respected.
- All data lives in Supabase Postgres behind Row Level Security; nothing is
  stored in localStorage.

## Getting started

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the whole content of
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   and then [`0002_videos.sql`](supabase/migrations/0002_videos.sql)
   (or `supabase db push` with the CLI linked to your project).
   This creates the tables, indexes, triggers, RLS policies, and the three
   storage buckets (`board-images`, `avatars`, `videos`).
3. **Authentication → URL Configuration**:
   - Site URL: your deployed app URL (e.g. `https://muse.vercel.app`)
   - Redirect URLs: add `https://<your-domain>/auth/confirm` (and
     `http://localhost:3000/auth/confirm` for local development).
4. (Optional, recommended for production) SMTP → configure a custom SMTP
   provider so reset/verification emails actually deliver.

### 2. Environment

Copy `.env.example` to `.env.local` and fill in values from
**Project Settings → API** in Supabase:

| Variable | Where |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | client + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server (RLS-enforced) |
| `SUPABASE_SERVICE_ROLE_KEY` | **not used by this app** — documented only |

> `.env.local` must never be committed. The app runs entirely with the anon
> key + RLS; no trusted server bypasses are needed.

### 3. Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start
npx tsc --noEmit   # type check
```

### 4. Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel (framework auto-detected).
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` in
   **Project → Settings → Environment Variables** (Production + Preview).
3. Deploy, then add your production URL + `/auth/confirm` redirect in
   Supabase Auth config (step 1.3 above).
4. No other configuration is required; the app uses server components and
   server actions only (no native Node APIs that need special runtime setup).

## Structure

```
src/
  proxy.ts               Supabase session refresh + auth redirects
  app/
    page.tsx             Landing
    (auth)/              login, register, forgot-password, reset-password
    auth/confirm/        Email link handler
    (app)/               dashboard, boards, explore, saved, settings
                         (sidebar shell, auth-guarded)
    board/[slug]/        Immersive moodboard (private for owner,
                         public for shared boards) — /board/xyz doubles
                         as the public share URL for board id xyz
    actions/             Server actions: auth, boards, items, profile
  components/            ui/ (shadcn) + app components + dialogs
  lib/
    supabase/            Browser/server client factories
    queries.ts           All reads (server-side, RLS-scoped)
    upload.ts            Client-side image upload + validation
supabase/migrations/     Full schema + RLS + storage SQL
```

## Security model (summary)

- RLS on every table. Boards: public rows readable by anyone, private rows
  owner-only; writes always owner-only. Items inherit visibility from their
  board server-side (`EXISTS` check), never from client input.
- Storage policies require `auth.uid()` as the first path folder, so users can
  only write/delete their own files; size and MIME types restricted.
- Passwords are handled exclusively by Supabase Auth.
- Auth redirects use server-side actions; `getUser()` validates the session
  against Supabase on every dynamic request (proxy refreshes cookies).

## Known MVP limitations

- **Storage is public-read** (files at unguessable `uid/uuid` paths). Private
  board images are not exposed in the UI, but URLs are technically public.
  Upgrade path: private buckets + signed URLs.
- Link items use the manual title/thumbnail you provide; there is no automatic
  Open Graph scraping.
- Lists are capped per query (100 boards, 500 items, 60 explore, 24 recent) —
  no infinite scroll yet.
- Upload shows an indeterminate progress bar (Supabase JS has no progress
  callback); large uploads ride the browser connection directly to Storage.
- About/Privacy/Terms pages are placeholder text.
- Email-based signup confirmation depends on your Supabase mail delivery
  (built-in sender is rate-limited; configure SMTP for production).
- Theme and accent are stored in cookies — they apply per browser/device,
  not synced to the account.
- Uploaded videos play as-is (MP4/WebM/OGG); no transcoding or streaming
  (HLS) pipeline.
