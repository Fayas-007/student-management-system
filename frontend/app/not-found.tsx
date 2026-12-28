import type { Metadata } from "next";
import { Wordmark } from "@/components/shell/Wordmark";
import { ButtonLink } from "@/components/ui/Button";
import { StudyPattern } from "@/components/ui/StudyPattern";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      <StudyPattern moving className="text-accent/8 dark:hidden" />
      <div className="relative flex flex-col items-center">
        <Wordmark />
        <h1 className="mt-8 text-2xl font-semibold text-ink">Page not found</h1>
        <p className="mt-1.5 max-w-sm text-sm text-muted">The address may be wrong, or the page was moved.</p>
        <ButtonLink href="/" className="mt-6">
          Go to the start page
        </ButtonLink>
      </div>
    </main>
  );
}
