import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <p>
        MUSE is a personal inspiration tool. You keep full ownership of
        everything you upload and create; by uploading you confirm you have the
        rights to do so.
      </p>
      <p>
        Public boards are visible to other users. Do not share content you have
        no right to distribute.
      </p>
      <p>
        The service is provided “as is”, without warranty. Feature limits may
        apply (image uploads are capped at 5 MB per file; JPEG, PNG, WEBP, GIF,
        AVIF only).
      </p>
      <p>
        This is an MVP placeholder policy — replace it with your own legal text
        before a real launch.
      </p>
    </LegalPage>
  );
}
