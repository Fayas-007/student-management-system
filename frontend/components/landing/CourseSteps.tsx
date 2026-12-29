import { Award, BookOpen, FileText, type LucideIcon, Upload } from "lucide-react";
import { Photo } from "@/components/ui/Photo";
import { cx } from "@/lib/cx";
import type { PhotoName } from "@/lib/photos";
import { type AreaTone, solid } from "@/lib/tones";

const steps: { title: string; text: string; icon: LucideIcon; tone: AreaTone; photo: PhotoName }[] = [
  {
    title: "A subject is offered",
    text: "An administrator chooses the term, the teacher and the batch.",
    icon: BookOpen,
    tone: "teal",
    photo: "planning",
  },
  { title: "Work is set", text: "The teacher publishes an assignment with a due date.", icon: FileText, tone: "teal", photo: "communication" },
  { title: "Students hand it in", text: "They can replace their answer until the due date.", icon: Upload, tone: "teal", photo: "essay" },
  { title: "It is marked", text: "Marks and feedback go back to each student.", icon: Award, tone: "gold", photo: "meeting" },
];

// The line between the steps fills while the page scrolls: across on wide screens, and
// down on small ones.
export function CourseSteps() {
  return (
    <div className="follow relative">
      <div aria-hidden className="absolute top-6 bottom-12 left-6 w-0.5 -translate-x-1/2 bg-line lg:hidden">
        <div className="fill-down size-full origin-top bg-gold" />
      </div>
      <div aria-hidden className="absolute top-6 right-[calc(25%-1.5rem)] left-6 h-0.5 -translate-y-1/2 bg-line max-lg:hidden">
        <div className="fill-across size-full origin-left bg-gold" />
      </div>
      <ol className="relative grid gap-9 lg:grid-cols-4 lg:gap-6">
        {steps.map((step, i) => (
          <li key={step.title} className="group reveal flex gap-5 lg:flex-col lg:gap-6">
            <span className={cx("flex size-12 shrink-0 items-center justify-center rounded-full ring-6 ring-surface transition-[scale] duration-300 group-hover:scale-115 dark:ring-paper", solid[step.tone])}>
              <step.icon aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1 overflow-hidden rounded-panel border border-line bg-surface transition-[translate,box-shadow,border-color] duration-300 group-hover:-translate-y-1.5 group-hover:border-gold group-hover:shadow-float">
              <span className="block h-40 overflow-hidden max-sm:h-32">
                <Photo lazy name={step.photo} className="size-full transition-[scale] duration-500 group-hover:scale-110" />
              </span>
              <div className="p-5">
                <h3 className="text-lg font-semibold">
                  {i + 1}. {step.title}
                </h3>
                <p className="mt-1.5 text-sm text-muted">{step.text}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
