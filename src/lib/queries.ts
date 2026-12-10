import { createClient } from "@/lib/supabase/server";
import type { Board, Item, Profile } from "@/lib/types";

export type BoardWithMeta = Board & {
  profiles?: Pick<Profile, "username" | "display_name" | "avatar_url"> | null;
  items?: { count: number }[];
};
export type ItemWithBoard = Item & {
  boards?: Pick<Board, "title" | "slug" | "is_public" | "user_id"> | null;
};

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  return { user, profile: (data as Profile | null) ?? null };
}

export async function getUserBoards(userId: string, query?: string) {
  const supabase = await createClient();
  let q = supabase
    .from("boards")
    .select("*, items(count)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (query) q = q.ilike("title", `%${query}%`);
  const { data } = await q;
  return (data as BoardWithMeta[]) ?? [];
}

export async function getRecentItems(userId: string, limit = 24) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("*, boards(title, slug, is_public, user_id)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as ItemWithBoard[]) ?? [];
}

export async function getBoardContext(slug: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: board } = await supabase
    .from("boards")
    .select("*, profiles(username, display_name, avatar_url)")
    .eq("slug", slug)
    .maybeSingle();
  if (!board) return null;

  const typed = board as BoardWithMeta;
  const isOwner = !!user && user.id === typed.user_id;

  const [{ data: itemsData }, savedResult] = await Promise.all([
    supabase
      .from("items")
      .select("*")
      .eq("board_id", typed.id)
      .order("position", { ascending: true })
      // shortcut: capped at 500 items/board; add pagination if boards grow.
      .limit(500),
    user
      ? supabase.from("saved_items").select("item_id").eq("user_id", user.id)
      : Promise.resolve({ data: [] }),
  ]);

  return {
    board: typed,
    isOwner,
    items: (itemsData as Item[]) ?? [],
    savedIds: new Set<string>(
      ((savedResult.data as { item_id: string }[]) ?? []).map((s) => s.item_id)
    ),
    userId: user?.id ?? null,
  };
}

export async function getPublicBoards(opts: { q?: string; category?: string }) {
  const supabase = await createClient();
  let q = supabase
    .from("boards")
    .select(
      "*, profiles(username, display_name, avatar_url), items(count)"
    )
    .eq("is_public", true)
    .order("updated_at", { ascending: false })
    .limit(60);
  if (opts.q) q = q.ilike("title", `%${opts.q}%`);
  if (opts.category && opts.category !== "All")
    q = q.eq("category", opts.category);
  const { data } = await q;
  return (data as BoardWithMeta[]) ?? [];
}

export async function getSavedItems(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_items")
    .select(
      "created_at, items(*, boards(title, slug, is_public, user_id))"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  return (
    ((data as unknown as { items: ItemWithBoard | null }[]) ?? [])
      .map((r) => r.items)
      .filter(Boolean) as ItemWithBoard[]
  );
}

export async function getUserBoardsLite(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("boards")
    .select("id, title, slug")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  return (data as Pick<Board, "id" | "title" | "slug">[]) ?? [];
}

export async function getSavedIds(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_items")
    .select("item_id")
    .eq("user_id", userId)
    .limit(1000);
  return new Set<string>(((data as { item_id: string }[]) ?? []).map((r) => r.item_id));
}

export async function searchProfiles(q: string) {
  const supabase = await createClient();
  const safe = q.trim().replace(/^@+/, "").replace(/[,()]/g, '');
  if (!safe) return [];
  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, bio')
    .or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`)
    .order('username')
    .limit(8);
  return data ?? [];
}

export async function getProfileByUsername(username: string) {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .maybeSingle();
  if (!profile) return null;
  const { data } = await supabase
    .from('boards')
    .select('*, items(count)')
    .eq('user_id', profile.id)
    .eq('is_public', true)
    .order('updated_at', { ascending: false })
    .limit(60);
  return { profile, boards: (data as BoardWithMeta[]) ?? [] };
}
