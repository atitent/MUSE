export type ItemType = "image" | "link" | "note" | "palette" | "video" | "canvas";

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
};

export type Board = {
  id: string;
  user_id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_url: string | null;
  category: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type Item = {
  id: string;
  board_id: string;
  user_id: string;
  type: ItemType;
  title: string | null;
  description: string | null;
  image_url: string | null;
  external_url: string | null;
  content: string | null;
  colors: string[];
  metadata: Record<string, unknown>;
  position: number;
  created_at: string;
  updated_at: string;
};

export const CATEGORIES = [
  "Architecture",
  "Interior",
  "Photography",
  "Fashion",
  "Graphic Design",
  "UI/UX",
  "Nature",
  "Lifestyle",
  "Other",
] as const;
