import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo className="text-xl" />
      <div>
        <p className="text-7xl font-semibold tracking-tight text-faint">404</p>
        <h1 className="mt-2 text-2xl font-medium">Lost in inspiration</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          This page doesn't exist — or the board is private and not yours to
          see.
        </p>
      </div>
      <div className="flex gap-2">
        <Link href="/">
          <Button variant="outline">
            <Home />
            Home
          </Button>
        </Link>
        <Link href="/dashboard">
          <Button>
            <Compass />
            Go to dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
