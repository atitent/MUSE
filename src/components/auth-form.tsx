"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Eye, EyeOff } from "lucide-react";
import {
  forgotPassword,
  signIn,
  signInWithGoogle,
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

// Password input with a reveal toggle; type="button" so it never submits.
function PasswordField({
  id,
  label,
  autoComplete,
  minLength,
}: {
  id: string;
  label: string;
  autoComplete: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder="••••••••"
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-0 top-0 grid h-full w-10 place-items-center text-faint transition-colors hover:text-foreground"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}

export function AuthForm({
  mode,
  initialError,
  google = false,
}: {
  mode: keyof typeof CONFIG;
  initialError?: string;
  google?: boolean;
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
        <PasswordField
          id="password"
          label="Password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "login" ? undefined : 8}
        />
      )}

      {mode === "register" && (
        <PasswordField id="confirm" label="Confirm password" autoComplete="new-password" minLength={8} />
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

      {google && (mode === "login" || mode === "register") && (
        <>
          <div className="flex items-center gap-3 text-xs text-faint">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button type="submit" variant="outline" formAction={signInWithGoogle}>
            <GoogleIcon />
            Continue with Google
          </Button>
        </>
      )}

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

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.46a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.58-5.18 3.58-8.82Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3a7.2 7.2 0 0 1-10.59-3.91H1.46v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.47 14.18a7.16 7.16 0 0 1 0-4.36V6.73H1.46a12.04 12.04 0 0 0 0 10.54l4.01-3.09Z" />
      <path fill="#EA4335" d="M12 4.82c1.74 0 3.3.6 4.53 1.77l3.38-3.38A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.46 6.73l4.01 3.09A7.14 7.14 0 0 1 12 4.82Z" />
    </svg>
  );
}
