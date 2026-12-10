import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-10">
        <Logo className="text-xl" />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
