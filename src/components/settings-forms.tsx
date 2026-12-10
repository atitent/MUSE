"use client";

import { useRef, useState, useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LoaderCircle, Moon, Sun, UserRound } from "lucide-react";
import { changePassword } from "@/app/actions/auth";
import { updateProfile } from "@/app/actions/profile";
import { setAppearance } from "@/app/actions/theme";
import { uploadImage } from "@/lib/upload";
import { ACCENTS, type AccentKey, type ThemeMode } from "@/lib/theme";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function SettingsForms({ profile }: { profile: Profile }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [pwState, pwAction, pwPending] = useActionState(changePassword, {});

  const [form, setForm] = useState({
    username: profile.username,
    display_name: profile.display_name ?? "",
    bio: profile.bio ?? "",
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);

  async function pickAvatar(file: File) {
    setUploading(true);
    try {
      const url = await uploadImage("avatars", file, profile.id);
      const res = await updateProfile({ avatar_url: url });
      if (res.error) return toast.error(res.error);
      setAvatarUrl(url);
      toast.success("Avatar updated.");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function save() {
    startTransition(async () => {
      const res = await updateProfile(form);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Profile saved.");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-8">
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-medium">Profile</h2>
        <div className="mt-5 flex items-center gap-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void pickAvatar(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-label="Upload avatar"
            className="group relative rounded-full"
          >
            <Avatar className="size-16">
              {avatarUrl && <AvatarImage src={avatarUrl} />}
              <AvatarFallback className="text-lg">
                <UserRound className="size-6" />
              </AvatarFallback>
            </Avatar>
            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/60 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100">
              {uploading ? "…" : "Change"}
            </span>
          </button>
          <div>
            <p className="text-sm text-muted-foreground">
              JPG, PNG, WEBP · max 5 MB
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              maxLength={30}
            />
            <p className="text-xs text-faint">muse.app/board/… uses this name</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="display">Display name</Label>
            <Input
              id="display"
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
              maxLength={60}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={form.bio}
              rows={3}
              maxLength={280}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Designer collecting light and concrete."
            />
          </div>
        </div>
        <Button className="mt-5" onClick={save} disabled={pending || uploading}>
          {pending && <LoaderCircle className="animate-spin" />}
          Save profile
        </Button>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-medium">Password</h2>
        <form
          action={pwAction}
          className="mt-5 grid gap-4 sm:max-w-sm"
        >
          <div className="grid gap-2">
            <Label htmlFor="new-pw">New password</Label>
            <Input
              id="new-pw"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-pw">Confirm password</Label>
            <Input
              id="confirm-pw"
              name="confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          {pwState.error && (
            <p className="text-sm text-destructive">{pwState.error}</p>
          )}
          {pwState.ok && (
            <p className="text-sm text-brand">Password updated.</p>
          )}
          <Button type="submit" variant="outline" disabled={pwPending}>
            {pwPending && <LoaderCircle className="animate-spin" />}
            Update password
          </Button>
        </form>
      </section>
    </div>
  );
}

export function AppearanceSection({
  theme: initialTheme,
  accent: initialAccent,
}: {
  theme: ThemeMode;
  accent: AccentKey;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [accent, setAccent] = useState<AccentKey>(initialAccent);
  const [pending, startTransition] = useTransition();

  function apply(next: { theme?: ThemeMode; accent?: AccentKey }) {
    const t = next.theme ?? theme;
    const a = next.accent ?? accent;
    setTheme(t);
    setAccent(a);
    startTransition(async () => {
      await setAppearance({ theme: t, accent: a });
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-medium">Appearance</h2>
      <div className="mt-5 grid gap-6">
        <div className="grid gap-2">
          <span className="text-sm text-muted-foreground">Theme</span>
          <div className="flex gap-1.5 rounded-xl bg-elevated/60 p-1.5 sm:w-fit">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                disabled={pending}
                onClick={() => apply({ theme: t })}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium capitalize transition-colors ${
                  theme === t
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "dark" ? <Moon /> : <Sun />}
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <span className="text-sm text-muted-foreground">Accent color</span>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => {
              const active = accent === a.key;
              return (
                <button
                  key={a.key}
                  type="button"
                  disabled={pending}
                  aria-label={a.label}
                  aria-pressed={active}
                  title={a.label}
                  onClick={() => apply({ accent: a.key })}
                  className={`size-9 rounded-full border border-white/15 transition-transform hover:scale-110 ${
                    active
                      ? "ring-2 ring-foreground/70 ring-offset-2 ring-offset-card"
                      : ""
                  }`}
                  style={{
                    background:
                      theme === "dark" ? a.dark : a.light,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
