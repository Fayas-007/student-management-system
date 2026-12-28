"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import AuthCard, { AuthLoading } from "@/components/AuthCard";
import { CodeInput } from "@/components/CodeInput";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { codeProblem, emailProblem, newPasswordProblem, repeatProblem } from "@/lib/validate";

function ResetForm() {
  const router = useRouter();
  const sentTo = useSearchParams().get("email") ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const form = useForm({ email: sentTo, code: "", password: "", repeat: "" }, (v) => ({
    email: emailProblem(v.email),
    code: codeProblem(v.code),
    password: newPasswordProblem(v.password, v.email),
    repeat: repeatProblem(v.repeat, v.password),
  }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.check(e.currentTarget)) return;

    const { email, code, password } = form.values;
    setError("");
    setBusy(true);

    try {
      await api("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), code, newPassword: password }),
      });
      router.push("/login?reset=1");
    } catch (e) {
      setError(errorMessage(e, "Could not change the password. Try again."));
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Choose a new password"
      // The server never says whether an account exists, so neither do we.
      subtitle={sentTo ? `If ${sentTo} has an account, a 6-digit code is in its inbox.` : "Enter the 6-digit code from the email."}
      footer={<TextLink href="/login">Back to sign in</TextLink>}
    >
      <form noValidate onSubmit={submit} className="space-y-5">
        {error && <Alert>{error}</Alert>}

        {!sentTo && (
          <Field label="Email" error={form.errors.email}>
            <Input type="email" autoComplete="email" {...form.text("email")} />
          </Field>
        )}

        <Field label="Code" error={form.errors.code}>
          <CodeInput
            value={form.values.code}
            onChange={(code) => form.set("code", code)}
            onBlur={() => form.values.code && form.visit("code")}
          />
        </Field>

        <Field label="New password" hint="At least 8 characters." error={form.errors.password}>
          <PasswordInput autoComplete="new-password" {...form.text("password")} />
        </Field>

        <Field label="Repeat the password" error={form.errors.repeat}>
          <PasswordInput autoComplete="new-password" {...form.text("repeat")} />
        </Field>

        <Button type="submit" variant="primary" loading={busy} className="w-full">
          Change password
        </Button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <ResetForm />
    </Suspense>
  );
}
