"use client";

import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { type LoginResponse, saveSession } from "@/lib/session";
import { newPasswordProblem, repeatProblem, required } from "@/lib/validate";

export function ChangePasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const form = useForm({ current: "", password: "", repeat: "" }, (v) => ({
    current: required(v.current, "Enter your current password."),
    password:
      newPasswordProblem(v.password) ??
      (v.password === v.current ? "This is your current password. Choose a new one." : undefined),
    repeat: repeatProblem(v.repeat, v.password),
  }));

  async function submit() {
    // The old login ends on every device. This one gets a new token.
    saveSession(
      await api<LoginResponse>("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: form.values.current, newPassword: form.values.password }),
      })
    );
  }

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title="Change password"
      description="Your other devices have to sign in again."
      submitLabel="Change password"
      saved="Password changed"
      check={form.check}
      changed={form.changed}
      save={submit}
    >
      <Field
        label="Current password"
        hint="The first time, this is the password from the office."
        action={<TextLink href="/forgot-password">Forgot password?</TextLink>}
        error={form.errors.current}
      >
        <PasswordInput autoComplete="current-password" {...form.text("current")} />
      </Field>
      <Field label="New password" hint="At least 8 characters." error={form.errors.password}>
        <PasswordInput autoComplete="new-password" {...form.text("password")} />
      </Field>
      <Field label="Repeat the new password" error={form.errors.repeat}>
        <PasswordInput autoComplete="new-password" {...form.text("repeat")} />
      </Field>
    </FormSheet>
  );
}
