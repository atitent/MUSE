import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { isGoogleEnabled } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const google = await isGoogleEnabled();
  return <AuthForm mode="register" google={google} />;
}
