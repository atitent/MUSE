import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { isGoogleEnabled } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const google = await isGoogleEnabled();
  return (
    <AuthForm
      mode="login"
      google={google}
      initialError={
        error ? "We couldn't sign you in. Try again or reset your password." : undefined
      }
    />
  );
}
