import { redirect } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { getCurrentUser } from "@/lib/queries";
import { AppNav } from "@/components/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getCurrentUser();
  if (!ctx?.user || !ctx.profile) redirect("/login");

  return (
    <MotionConfig reducedMotion="user">
      <AppNav profile={ctx.profile} />
      <main className="min-h-dvh pt-14 md:pl-60 md:pt-0">{children}</main>
    </MotionConfig>
  );
}
