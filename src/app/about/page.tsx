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
     <p style={{fontSize:'20px'}}>Made for OG (chcę 6 😭)</p>

			<style>{`
				@keyframes rainbow {
					0% { background-position: 0% center; }
					100% { background-position: 300% center; }
				}

				@keyframes rotateText {
					from { transform: rotate(0deg); }
					to { transform: rotate(360deg); }
				}
			`}</style>

			<p
				style={{
					fontSize: '50px',
					fontWeight: 'bold',
					background:
						'linear-gradient(90deg, red, orange, yellow, lime, cyan, blue, violet, red)',
					backgroundSize: '300% auto',
					backgroundClip: 'text',
					WebkitBackgroundClip: 'text',
					color: 'transparent',
					animation: 'rainbow 4s linear infinite',
					textAlign: 'center',
					margin: '100px',
					animation:
						'rainbow 4s linear infinite, rotateText 2s linear infinite',
					display: 'inline-block',
				}}
			>
				Ketsko Pedał
			</p>
    </LegalPage>
  );
}
