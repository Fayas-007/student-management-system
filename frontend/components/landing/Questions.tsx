import { Plus } from "lucide-react";
import { Photo } from "@/components/ui/Photo";

const questions = [
  {
    q: "How do I get an account?",
    a: "The office of your institute adds you with your email address and gives you a first password. You can't make an account yourself.",
  },
  {
    q: "Can I sign in with Google?",
    a: "Yes, with the email address that the office has added. Other Google accounts don't get in.",
  },
  {
    q: "Can I change my password?",
    a: "Yes, whenever you want. Open the menu with your name and choose Change password.",
  },
  {
    q: "Can I change work that I handed in?",
    a: "Yes, until the due date, as long as the teacher has not marked it.",
  },
  {
    q: "Who can see my marks?",
    a: "You, the teacher of the subject and the administrators. Other students can't.",
  },
];

// One answer is open at a time. On wide screens a photo stands next to them.
export function Questions() {
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="divide-y divide-line border-y border-line">
        {questions.map(({ q, a }) => (
          <details key={q} name="questions" className="unfold group">
            <summary className="flex min-h-16 list-none items-center justify-between gap-4 rounded-control py-3 text-lg font-medium transition-[color,padding] duration-200 hover:pl-2 hover:text-accent [&::-webkit-details-marker]:hidden">
              {q}
              <Plus aria-hidden className="size-5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-45 group-hover:text-accent" />
            </summary>
            <p className="max-w-2xl pb-5 text-base leading-7 text-muted">{a}</p>
          </details>
        ))}
      </div>
      <div className="group reveal reveal-right h-96 overflow-hidden rounded-panel max-lg:hidden">
        <Photo lazy name="readingRoom" className="size-full transition-[scale] duration-700 group-hover:scale-105" />
      </div>
    </div>
  );
}
