"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthCard, { AuthLoading } from "@/components/AuthCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { emailProblem, newPasswordProblem, repeatProblem, required } from "@/lib/validate";

export default function RegisterPage() {
  const router = useRouter();
  const checkingAuth = useAuthRedirect();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const form = useForm({ firstName: "", lastName: "", email: "", password: "", repeat: "" }, (v) => ({
    firstName: required(v.firstName, "Enter your first name."),
    lastName: required(v.lastName, "Enter your last name."),
    email: emailProblem(v.email),
    password: newPasswordProblem(v.password),
    repeat: repeatProblem(v.repeat, v.password),
  }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.check(e.currentTarget)) return;

    const { firstName, lastName, password } = form.values;
    const email = form.values.email.trim();
    setError("");
    setBusy(true);

    try {
      // The server always creates a student. Staff accounts are made by an administrator.
      await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ firstName: firstName.trim(), lastName: lastName.trim(), email, password }),
      });
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (e) {
      setError(errorMessage(e, "Could not create the account. Try again."));
      setBusy(false);
    }
  }

  if (checkingAuth) return <AuthLoading />;

  return (
    <AuthCard
      title="Create a student account"
      subtitle="An administrator approves new accounts before the first sign-in. Teachers get their account from the institute."
      footer={
        <>
          Already have an account? <TextLink href="/login">Sign in</TextLink>
        </>
      }
    >
      <form noValidate onSubmit={submit} className="space-y-5">
        {error && <Alert>{error}</Alert>}

        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <Field label="First name" error={form.errors.firstName}>
            <Input autoComplete="given-name" {...form.text("firstName")} />
          </Field>
          <Field label="Last name" error={form.errors.lastName}>
            <Input autoComplete="family-name" {...form.text("lastName")} />
          </Field>
        </div>

        <Field label="Email" hint="We send a code to this address." error={form.errors.email}>
          <Input type="email" autoComplete="email" {...form.text("email")} />
        </Field>

        <Field label="Password" hint="At least 8 characters." error={form.errors.password}>
          <PasswordInput autoComplete="new-password" {...form.text("password")} />
        </Field>

        <Field label="Repeat the password" error={form.errors.repeat}>
          <PasswordInput autoComplete="new-password" {...form.text("repeat")} />
        </Field>

        <Button type="submit" variant="primary" loading={busy} className="w-full">
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
