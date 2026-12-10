import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
      <p>
        MUSE stores your email address (via Supabase Auth), your profile
        information, the boards and items you create, and the images you upload
        to Supabase Storage.
      </p>
      <p>
        Boards are private by default. Only you can see private boards and their
        contents. Public boards and their items are visible to anyone with the
        link, and public boards appear in Explore.
      </p>
      <p>
        You can delete any board, item or your entire account's content at any
        time. Deleting your Supabase auth user cascades to your profile, boards,
        items and saved items.
      </p>
      <p>
        This is an MVP placeholder policy — replace it with your own legal text
        before a real launch.
      </p>
    </LegalPage>
  );
}
