"use client";

import { CalendarCheck, CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { TermSheet } from "@/components/admin/TermSheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Cards, InfoCard } from "@/components/ui/Cards";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { api, read } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatRelative, today } from "@/lib/format";
import { remove } from "@/lib/save";
import { sum } from "@/lib/stats";
import type { Offering, Term } from "@/lib/types";

const load = () => read<Term[]>("/api/terms");

const loadOfferings = () => read<Offering[]>("/api/offerings");
const dayNumber = (date: string) => new Date(date).getTime() / (24 * 60 * 60 * 1000);

export default function TermsPage() {
  const toast = useToast();
  const { data, error, reload } = useLoad(load);
  const offerings = useLoad(loadOfferings);
  const editor = useSheet<Term>();
  const deleter = useSheet<Term>();

  async function makeCurrent(term: Term) {
    try {
      await api(`/api/terms/${term.id}/current`, { method: "PUT" });
      toast(`${term.name} is now the current term`);
      void reload();
    } catch (e) {
      toast(errorMessage(e, "Could not change the current term."), "danger");
    }
  }

  return (
    <>
      <PageHeader
        title="Terms"
        count={data?.length}
        description="The parts of the academic year. New offerings start with the current term."
        actions={
          <Button variant="primary" onClick={() => editor.show()}>
            <Plus aria-hidden className="size-4" />
            Add term
          </Button>
        }
      />

      <Cards
        label="Terms"
        rows={data && [...data].sort((a, b) => b.startDate.localeCompare(a.startDate))}
        error={error}
        onRetry={reload}
        rowKey={(t) => t.id}
        empty={<EmptyState title="No terms yet">Add the first one, for example 2026 Semester 1.</EmptyState>}
      >
        {(t) => {
          const own = offerings.data?.filter((o) => o.termId === t.id);
          const missing = offerings.error ? "?" : undefined;

          return (
            <InfoCard
              icon={CalendarDays}
              tone={t.current ? "teal" : t.endDate < today() ? "slate" : "blue"}
              title={t.name}
              strong={t.current}
              badge={t.current && <Badge tone="ok">Current</Badge>}
              facts={[
                { label: "Offerings", value: own?.length ?? missing },
                { label: "Open", value: own?.filter((o) => o.status === "OPEN").length ?? missing },
                { label: "Enrollments", value: own ? sum(own, (o) => o.enrolledCount) : missing },
              ]}
              menu={[
                { label: "Make current", icon: CalendarCheck, disabled: t.current, onSelect: () => makeCurrent(t) },
                { label: "Edit", icon: Pencil, onSelect: () => editor.show(t) },
                "separator",
                { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(t) },
              ]}
            >
              <TermTime term={t} />
            </InfoCard>
          );
        }}
      </Cards>

      <TermSheet key={editor.id} open={editor.open} term={editor.item} onClose={editor.close} onSaved={reload} />

      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete ${deleter.item?.name}?`}
        confirmLabel="Delete term"
        onConfirm={async () => {
          await remove(`/api/terms/${deleter.item!.id}`);
          toast(`${deleter.item!.name} deleted`);
          void reload();
        }}
      >
        This works only when no course is offered in it. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}

// The dates, and how much of the term has passed.
function TermTime({ term: t }: { term: Term }) {
  const now = today();
  const length = dayNumber(t.endDate) - dayNumber(t.startDate);
  const passed = Math.min(length, Math.max(0, dayNumber(now) - dayNumber(t.startDate)));

  return (
    <>
      <p>
        {formatDate(t.startDate)} to {formatDate(t.endDate)}
      </p>
      <Progress value={passed} max={length} label={`Time passed in ${t.name}`} className="mt-3" />
      <p className="mt-1.5 text-ui text-muted">
        {now < t.startDate
          ? `Starts ${formatRelative(t.startDate)}`
          : now > t.endDate
            ? "Finished"
            : `Ends ${formatRelative(t.endDate)}`}
      </p>
    </>
  );
}
