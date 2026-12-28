"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthCard from "@/components/AuthCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { emailProblem } from "@/lib/validate";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const form = useForm({ email: "" }, (v) => ({ email: emailProblem(v.email) }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.check(e.currentTarget)) return;

    const email = form.values.email.trim();
    setError("");
    setBusy(true);

    try {
      await api("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (e) {
      setError(errorMessage(e, "Could not send the code. Try again."));
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Forgot password"
      subtitle="We send a 6-digit code to your email. With it you can choose a new password."
      footer={<TextLink href="/login">Back to sign in</TextLink>}
    >
      <form noValidate onSubmit={submit} className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field label="Email" error={form.errors.email}>
          <Input type="email" autoComplete="email" {...form.text("email")} />
        </Field>
        <Button type="submit" variant="primary" loading={busy} className="w-full">
          Send the code
        </Button>
      </form>
    </AuthCard>
  );
}
