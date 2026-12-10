"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(input: {
  username?: string;
  display_name?: string;
  bio?: string;
  avatar_url?: string | null;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const patch: Record<string, unknown> = {};
  if (input.username !== undefined) {
    const username = input.username
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 30);
    if (username.length < 3)
      return { error: "Username must be at least 3 characters (a-z, 0-9, - , _)." };
    const { data: taken } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username)
      .neq("id", user.id)
      .maybeSingle();
    if (taken) return { error: "That username is already taken." };
    patch.username = username;
  }
  if (input.display_name !== undefined)
    patch.display_name = input.display_name.trim().slice(0, 60) || null;
  if (input.bio !== undefined) patch.bio = input.bio.trim().slice(0, 280) || null;
  if (input.avatar_url !== undefined) patch.avatar_url = input.avatar_url;

  const { error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", user.id);
  if (error) return { error: "Could not save profile." };

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
  return {};
}
