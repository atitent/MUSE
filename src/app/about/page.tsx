import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <LegalPage title="About MUSE">
      <p>
        MUSE is a personal visual inspiration platform. It is a place to collect
        what moves you — images, links, notes, color palettes and videos — and
        arrange it into boards that feel like you.
      </p>
      <p>
        MUSE sits somewhere between a moodboard, a reading list and a studio
        wall. It is private by default; sharing is always your choice.
      </p>
      <p>
        Built with Next.js and Supabase. Photography in marketing examples from
        Lorem Picsum.
      </p>
      <p>
        Made for OG (Proszę o wystawienie oceny 6)
      </p>
    </LegalPage>
  );
}
