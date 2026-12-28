"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import AuthCard, { AuthLoading } from "@/components/AuthCard";
import { CodeInput } from "@/components/CodeInput";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextLink } from "@/components/ui/TextLink";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { type LoginResponse, mustWait, saveSession, waitingPage } from "@/lib/session";
import { codeProblem } from "@/lib/validate";

type Message = { tone: "danger" | "ok"; text: string } | null;

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const sendNow = params.get("resend") === "1";

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [cooldown, setCooldown] = useState(0);
  const sent = useRef(false);

  const form = useForm({ code: "" }, (v) => ({ code: codeProblem(v.code) }));

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = useCallback(async () => {
    try {
      await api("/api/auth/resend-code", { method: "POST", body: JSON.stringify({ email }) });
      setMessage({ tone: "ok", text: "We sent a new code to your email." });
      setCooldown(60);
    } catch (e) {
      setMessage({ tone: "danger", text: errorMessage(e, "Could not send a new code. Try again.") });
    }
  }, [email]);

  // Coming from sign-in with an unverified account: send a new code once.
  useEffect(() => {
    if (!sendNow || !email || sent.current) return;
    sent.current = true;
    void resend();
  }, [sendNow, email, resend]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.check(e.currentTarget)) return;

    setMessage(null);
    setBusy(true);

    try {
      saveSession(
        await api<LoginResponse>("/api/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ email, code: form.values.code }),
        })
      );
      router.push("/dashboard");
    } catch (e) {
      if (mustWait(e)) {
        router.push(waitingPage);
        return;
      }

      setMessage({ tone: "danger", text: errorMessage(e, "Could not check the code. Try again.") });
      setBusy(false);
    }
  }

  const back = <TextLink href="/login">Back to sign in</TextLink>;

  if (!email) {
    return (
      <AuthCard title="Verify your email">
        <p className="text-sm">
          This link does not say which account to verify. Sign in with your email and password, and we send a new code.
        </p>
        <p className="mt-4 text-sm">{back}</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Verify your email" subtitle={`Enter the 6-digit code we sent to ${email}.`} footer={back}>
      <form noValidate onSubmit={submit} className="space-y-5">
        {message && <Alert tone={message.tone}>{message.text}</Alert>}

        <Field label="Code" error={form.errors.code}>
          <CodeInput
            value={form.values.code}
            onChange={(code) => form.set("code", code)}
            onBlur={() => form.values.code && form.visit("code")}
          />
        </Field>

        <Button type="submit" variant="primary" loading={busy} className="w-full">
          Verify and continue
        </Button>
        <Button variant="quiet" onClick={resend} disabled={cooldown > 0} className="w-full tabular-nums">
          {cooldown > 0 ? `Send a new code in ${cooldown} s` : "Send a new code"}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <VerifyForm />
    </Suspense>
  );
}
