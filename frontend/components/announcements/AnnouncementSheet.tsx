"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Modal";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import type { Announcement } from "@/lib/notifications";
import type { Offering } from "@/lib/types";
import { required } from "@/lib/validate";

export type Audiences = {
  everyone: boolean;
  offerings: Offering[];
  batches: { id: number; name: string }[];
};

// Posts a new announcement, or edits one. Who it is for can't change afterwards.
// Give it a new key for each announcement, so that it starts empty.
export function AnnouncementSheet({
  open,
  onClose,
  audiences,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  audiences?: Audiences;
  editing?: Announcement;
  onSaved: (saved: Announcement) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // audience: "everyone", "offering:12" or "batch:3".
  const form = useForm(
    { audience: "", title: editing?.title ?? "", body: editing?.body ?? "" },
    (v) => ({
      audience: editing ? undefined : required(v.audience, "Choose who it is for."),
      title: required(v.title, "Enter a title."),
      body: required(v.body, "Write the message."),
    })
  );

  async function submit(element: HTMLFormElement) {
    if (!form.check(element)) return;

    const { audience, title, body } = form.values;
    const [kind, id] = audience.split(":");

    setSaving(true);
    setError("");

    try {
      const saved = editing
        ? await api<Announcement>(`/api/announcements/${editing.id}`, {
            method: "PUT",
            body: JSON.stringify({ title, body }),
          })
        : await api<Announcement>("/api/announcements", {
            method: "POST",
            body: JSON.stringify({
              title,
              body,
              offeringId: kind === "offering" ? Number(id) : null,
              batchId: kind === "batch" ? Number(id) : null,
            }),
          });

      onSaved(saved);
      onClose();
    } catch (e) {
      setError(errorMessage(e, "The announcement could not be saved."));
    }

    setSaving(false);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? "Edit announcement" : "New announcement"}
      description={editing ? `For: ${editing.audience}` : undefined}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" loading={saving}>
            {editing ? "Save" : "Post announcement"}
          </Button>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}

      {audiences && (
        <Field label="Who is it for?" error={form.errors.audience}>
          <Select {...form.text("audience")}>
            <option value="">Choose</option>
            {audiences.everyone && <option value="everyone">Everyone</option>}
            {audiences.offerings.length > 0 && (
              <optgroup label="Course offerings">
                {audiences.offerings.map((o) => (
                  <option key={o.id} value={`offering:${o.id}`}>
                    {o.courseCode} {o.courseName} ({o.termName}
                    {o.batchName ? `, ${o.batchName}` : ""})
                  </option>
                ))}
              </optgroup>
            )}
            {audiences.batches.length > 0 && (
              <optgroup label="Batches">
                {audiences.batches.map((b) => (
                  <option key={b.id} value={`batch:${b.id}`}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
        </Field>
      )}
      <Field label="Title" error={form.errors.title}>
        <Input {...form.text("title")} maxLength={200} />
      </Field>
      <Field label="Message" error={form.errors.body}>
        <Textarea {...form.text("body")} rows={8} maxLength={10000} />
      </Field>
    </Sheet>
  );
}
