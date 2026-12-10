"use client";

import { createClient } from "@/lib/supabase/client";
import { validateImageFile } from "@/lib/utils";

export async function uploadImage(
  bucket: "board-images" | "avatars",
  file: File,
  userId: string
): Promise<string> {
  const invalid = validateImageFile(file);
  if (invalid) throw new Error(invalid);

  const ext = (file.type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const supabase = createClient();

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
  });
  if (error) throw new Error("Upload failed. Check the file and try again.");

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export function loadImageDims(
  file: File
): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}
