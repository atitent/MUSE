import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles Supabase email-confirmation and password-recovery links (PKCE flow).
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const type = searchParams.get("type");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(
        `${origin}${type === "recovery" ? "/reset-password" : "/dashboard"}`
      );
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
