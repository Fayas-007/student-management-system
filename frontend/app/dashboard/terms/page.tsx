"use client";

import { CalendarCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { TermList } from "@/components/admin/TermList";
import { TermSheet } from "@/components/admin/TermSheet";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { api, read } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { remove } from "@/lib/save";
import type { Offering, Term } from "@/lib/types";

const load = () => read<Term[]>("/api/terms");

const loadOfferings = () => read<Offering[]>("/api/offerings");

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
        description="The parts of the academic year."
        actions={
          <Button variant="primary" onClick={() => editor.show()}>
            <Plus aria-hidden className="size-4" />
            Add term
          </Button>
        }
      />

      {data && data.length > 0 ? (
        <TermList
          terms={data}
          offerings={offerings.data}
          menu={(t) => [
            { label: "Make current", icon: CalendarCheck, disabled: t.current, onSelect: () => makeCurrent(t) },
            { label: "Edit", icon: Pencil, onSelect: () => editor.show(t) },
            "separator",
            { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(t) },
          ]}
        />
      ) : (
        <Panel>
          {data ? (
            <EmptyState title="No terms yet">Add the first one, for example 2026 Semester 1.</EmptyState>
          ) : error ? (
            <ErrorState title="Terms could not be loaded" message={error} onRetry={reload} />
          ) : (
            <Skeleton className="h-64 w-full" />
          )}
        </Panel>
      )}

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
        This works only when no subject is offered in it. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
