import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Globe, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/queries";
import {
  ACCENT_COOKIE,
  readAppearance,
  THEME_COOKIE,
} from "@/lib/theme";
import type { Board } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { PageTransition } from "@/components/page-transition";
import { AppearanceSection, SettingsForms } from "@/components/settings-forms";
import { BoardCard } from "@/components/board-card";
import type { BoardWithMeta } from "@/lib/queries";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await getCurrentUser();
  if (!ctx?.user || !ctx.profile) redirect("/login");

  const store = await cookies();
  const appearance = readAppearance(
    store.get(THEME_COOKIE)?.value,
    store.get(ACCENT_COOKIE)?.value
  );

  const supabase = await createClient();
  const { data } = await supabase
    .from("boards")
    .select("*, items(count)")
    .eq("user_id", ctx.profile.id)
    .eq("is_public", true)
    .order("updated_at", { ascending: false });
  const publicBoards = ((data as BoardWithMeta[]) ?? []) as BoardWithMeta[];

  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
          <form action={signOut}>
            <Button variant="outline" type="submit">
              <LogOut />
              Log out
            </Button>
          </form>
        </div>

        <div className="mt-8">
          <SettingsForms profile={ctx.profile} />
        </div>

        <div className="mt-8">
          <AppearanceSection
            theme={appearance.theme}
            accent={appearance.accent}
          />
        </div>

        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-lg font-medium">
            <Globe className="size-4 text-brand" />
            Public boards
          </h2>
          {publicBoards.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              You haven't made any board public yet. Share one from a board's
              settings.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {publicBoards.map((b) => (
                <BoardCard key={b.id} board={b} />
              ))}
            </div>
          )}
        </section>

        <p className="mt-10 text-xs text-faint">
          Signed in as {ctx.user.email}
        </p>
      </div>
    </PageTransition>
  );
}
