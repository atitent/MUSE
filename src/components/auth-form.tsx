"use client";

import { useActionState } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import {
  forgotPassword,
  signIn,
  signUp,
  updatePassword,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CONFIG = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to keep collecting.",
    action: signIn,
    submit: "Sign in",
  },
  register: {
    title: "Create your account",
    subtitle: "A space for everything that inspires you.",
    action: signUp,
    submit: "Create account",
  },
  forgot: {
    title: "Reset password",
    subtitle: "We'll email you a reset link.",
    action: forgotPassword,
    submit: "Send reset link",
  },
  reset: {
    title: "New password",
    subtitle: "Choose a new password for your account.",
    action: updatePassword,
    submit: "Update password",
  },
} as const;

export function AuthForm({
  mode,
  initialError,
}: {
  mode: keyof typeof CONFIG;
  initialError?: string;
}) {
  const cfg = CONFIG[mode];
  const [state, formAction, pending] = useActionState(cfg.action, {});

  if (state.needsVerification) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <h2 className="text-lg font-medium">Check your email</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A confirmation link is on its way. Open it to finish creating your account.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{cfg.title}</h1>
        <p className="text-sm text-muted-foreground">{cfg.subtitle}</p>
      </div>

      {mode !== "reset" && (
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </div>
      )}

      {(mode === "login" || mode === "register" || mode === "reset") && (
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "login" ? undefined : 8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="••••••••"
          />
        </div>
      )}

      {mode === "register" && (
        <div className="grid gap-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="••••••••"
          />
        </div>
      )}

      {(state.error || initialError) && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error ?? initialError}
        </p>
      )}

      {mode === "login" && (
        <p className="text-sm text-muted-foreground">
          Forgot your password?{" "}
          <Link href="/forgot-password" className="text-brand hover:underline">
            Reset it
          </Link>
        </p>
      )}

      <Button type="submit" disabled={pending} className="mt-2">
        {pending && <LoaderCircle className="animate-spin" />}
        {cfg.submit}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            No account?{" "}
            <Link href="/register" className="text-brand hover:underline">
              Get started
            </Link>
          </>
        ) : mode === "register" ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-brand hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <Link href="/login" className="text-brand hover:underline">
            Back to sign in
          </Link>
        )}
      </p>
    </form>
  );
}
