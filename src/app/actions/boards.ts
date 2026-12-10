"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { CATEGORIES } from "@/lib/types";

type BoardInput = {
  id?: string;
  title: string;
  description?: string;
  category?: string;
  is_public?: boolean;
  cover_url?: string | null;
};

async function uniqueSlug(supabase: Awaited<ReturnType<typeof createClient>>, base: string, id?: string) {
  let slug = base;
  for (let n = 2; n < 100; n++) {
    const { data } = await supabase.rpc("slug_taken", {
      p_slug: slug,
      p_board_id: id ?? null,
    });
    if (!data) return slug;
    slug = `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
}

export async function createBoard(input: BoardInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const title = input.title?.trim();
  if (!title || title.length > 120)
    return { error: "Board title is required (max 120 characters)." };
  const category = CATEGORIES.includes(input.category as (typeof CATEGORIES)[number])
    ? input.category!
    : "Other";

  const slug = await uniqueSlug(supabase, slugify(title));
  const { data, error } = await supabase
    .from("boards")
    .insert({
      user_id: user.id,
      title,
      slug,
      description: input.description?.trim() || null,
      category,
      is_public: !!input.is_public,
      cover_url: input.cover_url ?? null,
    })
    .select("slug")
    .single();
  if (error) return { error: "Could not create board." };

  revalidatePath("/dashboard");
  revalidatePath("/explore");
  return { slug: (data as { slug: string }).slug };
}

export async function updateBoard(id: string, input: BoardInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const title = input.title?.trim();
  if (!title || title.length > 120)
    return { error: "Board title is required (max 120 characters)." };

  const { data: existing } = await supabase
    .from("boards")
    .select("slug")
    .eq("id", id)
    .single();
  if (!existing) return { error: "Board not found." };

  const nextSlug =
    slugify(title) === slugify(existing.slug)
      ? existing.slug
      : await uniqueSlug(supabase, slugify(title), id);

  const { error } = await supabase
    .from("boards")
    .update({
      title,
      slug: nextSlug,
      description: input.description?.trim() || null,
      category: input.category,
      is_public: !!input.is_public,
      ...(input.cover_url !== undefined ? { cover_url: input.cover_url } : {}),
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "Could not update board." };

  revalidatePath("/dashboard");
  revalidatePath("/explore");
  revalidatePath(`/board/${existing.slug}`);
  return { slug: nextSlug };
}

export async function deleteBoard(id: string, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("boards").delete().eq("id", id);
  if (error) return { error: "Could not delete board." };
  revalidatePath("/dashboard");
  revalidatePath("/explore");
  revalidatePath(`/board/${slug}`);
  return {};
}

// Personal always-available canvas target for the dashboard "Sketch" button.
export async function getOrCreateSketchboard(): Promise<
  { id: string; slug: string } | { error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };
  const existing = await supabase
    .from("boards")
    .select("id, slug")
    .eq("user_id", user.id)
    .eq("title", "Sketchboard")
    .maybeSingle();
  if (existing.data) return existing.data as { id: string; slug: string };
  if (existing.error) return { error: "Could not open your sketchboard." };
  const created = await createBoard({
    title: "Sketchboard",
    description: "Quick canvas sketches from the dashboard.",
    category: "Other",
    is_public: false,
  });
  if ("error" in created && created.error) return { error: created.error };
  const row = await supabase
    .from("boards")
    .select("id, slug")
    .eq("slug", created.slug)
    .single();
  if (row.error) return { error: "Could not open your sketchboard." };
  return row.data as { id: string; slug: string };
}
