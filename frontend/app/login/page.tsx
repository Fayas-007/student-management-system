"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import AuthCard, { AuthLoading } from "@/components/AuthCard";
import GoogleButton from "@/components/GoogleButton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { type LoginResponse, mustWait, saveSession, waitingPage } from "@/lib/session";
import { emailProblem, required } from "@/lib/validate";

function LoginForm() {
  const router = useRouter();
  const wasReset = useSearchParams().get("reset") === "1";
  const checkingAuth = useAuthRedirect();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const form = useForm({ email: "", password: "" }, (v) => ({
    email: emailProblem(v.email),
    password: required(v.password, "Enter your password."),
  }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.check(e.currentTarget)) return;

    const email = form.values.email.trim();
    setError("");
    setBusy(true);

    try {
      saveSession(
        await api<LoginResponse>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password: form.values.password }),
        })
      );
      router.push("/dashboard");
    } catch (e) {
      if (e instanceof Error && e.message === "EMAIL_NOT_VERIFIED") {
        router.push(`/verify-email?resend=1&email=${encodeURIComponent(email)}`);
        return;
      }

      if (mustWait(e)) {
        router.push(waitingPage);
        return;
      }

      setError(errorMessage(e, "Could not sign in. Try again."));
      setBusy(false);
    }
  }

  if (checkingAuth) return <AuthLoading />;

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to see your subjects, assignments and results."
      footer={
        <>
          No account? The office of your institute adds you and gives you a first password.
        </>
      }
    >
      <form noValidate onSubmit={submit} className="space-y-5">
        {wasReset && !error && <Alert tone="ok">Your password is changed. Sign in with the new one.</Alert>}
        {error && <Alert>{error}</Alert>}

        <Field label="Email" error={form.errors.email}>
          <Input type="email" autoComplete="email" {...form.text("email")} />
        </Field>

        <Field
          label="Password"
          error={form.errors.password}
          action={<TextLink href="/forgot-password">Forgot password?</TextLink>}
        >
          <PasswordInput autoComplete="current-password" {...form.text("password")} />
        </Field>

        <Button type="submit" variant="primary" loading={busy} className="w-full">
          Sign in
        </Button>
      </form>
      <GoogleButton />
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <LoginForm />
    </Suspense>
  );
}
