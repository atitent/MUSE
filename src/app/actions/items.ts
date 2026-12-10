"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ItemType } from "@/lib/types";
import { isHexColor, isValidUrl, youtubeId } from "@/lib/utils";

type ItemInput = {
  board_id: string;
  type: ItemType;
  title?: string;
  description?: string;
  image_url?: string | null;
  external_url?: string | null;
  content?: string | null;
  colors?: string[];
  metadata?: Record<string, unknown>;
};

function validateFields(input: ItemInput): string | null {
  switch (input.type) {
    case "image":
      if (!input.image_url) return "Upload an image first.";
      break;
    case "link":
      if (!input.external_url || !isValidUrl(input.external_url))
        return "Enter a valid URL (https://…).";
      break;
    case "note":
      if (!input.content?.trim()) return "Note text is required.";
      if (input.content.length > 5000) return "Note is too long (max 5000 characters).";
      break;
    case "palette":
      if (!input.colors || input.colors.length < 2)
        return "Add at least two colors.";
      if (input.colors.length > 10) return "Max 10 colors per palette.";
      if (!input.colors.every(isHexColor)) return "All colors must be valid HEX values.";
      break;
    case "video":
      if (!input.external_url || !isValidUrl(input.external_url))
        return "Enter a valid video URL.";
      break;
    case "canvas":
      if (!input.image_url) return "Draw something first.";
      break;
    default:
      return "Unknown item type.";
  }
  return null;
}

export async function createItem(input: ItemInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const invalid = validateFields(input);
  if (invalid) return { error: invalid };

  const { count } = await supabase
    .from("items")
    .select("*", { count: "exact", head: true })
    .eq("board_id", input.board_id);

  const { error } = await supabase.from("items").insert({
    board_id: input.board_id,
    user_id: user.id,
    type: input.type,
    title: input.title?.trim() || null,
    description: input.description?.trim() || null,
    image_url: input.image_url ?? null,
    external_url: input.external_url ?? null,
    content: input.content ?? null,
    colors: input.colors ?? [],
    metadata: input.metadata ?? {},
    position: count ?? 0,
  });
  if (error) return { error: "Could not save item." };

  // No cover set yet? First image/canvas/video becomes the board cover.
  if (input.type === "image" || input.type === "canvas" || input.type === "video") {
    const yt = input.external_url ? youtubeId(input.external_url) : null;
    const autoCover =
      input.type === "image" || input.type === "canvas"
        ? input.image_url ?? null
        : yt
          ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`
          : input.metadata?.is_file
            ? input.external_url ?? null
            : null;
    if (autoCover)
      await supabase
        .from("boards")
        .update({ cover_url: autoCover })
        .eq("id", input.board_id)
        .is("cover_url", null);
  }

  revalidatePath(`/board`);
  revalidatePath("/dashboard");
  return {};
}

export async function updateItem(id: string, input: ItemInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const invalid = validateFields({ ...input, type: input.type });
  if (invalid) return { error: invalid };

  const { error } = await supabase
    .from("items")
    .update({
      title: input.title?.trim() || null,
      description: input.description?.trim() || null,
      image_url: input.image_url ?? null,
      external_url: input.external_url ?? null,
      content: input.content ?? null,
      colors: input.colors ?? [],
      metadata: input.metadata ?? {},
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "Could not update item." };

  revalidatePath(`/board`);
  return {};
}

export async function deleteItem(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };
  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "Could not delete item." };
  revalidatePath("/dashboard");
  revalidatePath("/saved");
  revalidatePath(`/board`);
  return {};
}

// Copy an item into another of the user's boards ("Save to board").
export async function copyItem(itemId: string, targetBoardId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: item } = await supabase
    .from("items")
    .select("*")
    .eq("id", itemId)
    .single();
  if (!item) return { error: "Item not found." };

  const { error } = await supabase.from("items").insert({
    ...item,
    id: undefined,
    board_id: targetBoardId,
    user_id: user.id,
    created_at: undefined,
    updated_at: undefined,
  });
  if (error) return { error: "Could not copy item." };
  revalidatePath(`/board`);
  return {};
}

export async function toggleSaved(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: existing } = await supabase
    .from("saved_items")
    .select("id")
    .eq("user_id", user.id)
    .eq("item_id", itemId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("saved_items")
      .delete()
      .eq("id", existing.id);
    if (error) return { error: "Could not unsave item." };
    revalidatePath("/saved");
    return { saved: false };
  }

  const { error } = await supabase
    .from("saved_items")
    .insert({ user_id: user.id, item_id: itemId });
  if (error)
    return { error: "Could not save item." };
  revalidatePath("/saved");
  revalidatePath(`/board`);
  return { saved: true };
}
