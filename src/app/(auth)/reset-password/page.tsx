import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "New password" };

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}
