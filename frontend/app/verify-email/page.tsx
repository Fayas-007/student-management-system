"use client";

import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { api } from "@/lib/api";
import AuthCard, {
    Alert,
    buttonClass,
    inputClass,
    labelClass,
} from "@/components/AuthCard";

type LoginResponse = {
    token: string;
    refreshToken: string;
    email: string;
    role: string;
};

function VerifyForm() {
    const router = useRouter();
    const params = useSearchParams();
    const email = params.get("email") ?? "";

    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const [cooldown, setCooldown] = useState(0);
    const autoResent = useRef(false);

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);

        return () => clearTimeout(timer);
    }, [cooldown]);

    async function resend() {
        setError("");
        setInfo("");

        try {
            await api("/api/auth/resend-code", {
                method: "POST",
                body: JSON.stringify({ email }),
            });

            setInfo("A new code has been sent to your email.");
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Could not resend the code."
            );
        }

        setCooldown(60);
    }

    // Coming from login with an unverified account: send a fresh code once.
    useEffect(() => {
        if (params.get("resend") === "1" && email && !autoResent.current) {
            autoResent.current = true;
            resend();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setInfo("");
        setLoading(true);

        try {
            const result = await api<LoginResponse>("/api/auth/verify-email", {
                method: "POST",
                body: JSON.stringify({ email, code: code.trim() }),
            });

            localStorage.setItem("token", result.token);
            localStorage.setItem("refreshToken", result.refreshToken);
            localStorage.setItem("email", result.email);
            localStorage.setItem("role", result.role);

            router.push("/dashboard");
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Verification failed."
            );
        } finally {
            setLoading(false);
        }
    }

    if (!email) {
        return (
            <AuthCard
                title="Verify your email"
                subtitle="We couldn't tell which account to verify."
            >
                <Link
                    href="/login"
                    className="text-sm font-semibold text-[#2563EB]"
                >
                    Back to sign in
                </Link>
            </AuthCard>
        );
    }

    return (
        <AuthCard
            title="Verify your email"
            subtitle={`Enter the 6-digit code we sent to ${email}.`}
        >
            <form onSubmit={handleSubmit}>
                <label htmlFor="code" className={labelClass}>
                    Verification code
                </label>

                <input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) =>
                        setCode(event.target.value.replace(/\D/g, ""))
                    }
                    placeholder="123456"
                    required
                    className={`${inputClass} text-center text-lg tracking-[0.4em]`}
                />

                {error && <Alert kind="error">{error}</Alert>}
                {info && <Alert kind="info">{info}</Alert>}

                <button
                    type="submit"
                    disabled={loading || code.length !== 6}
                    className={buttonClass}
                >
                    {loading ? "Verifying..." : "Verify and continue"}
                </button>

                <div className="mt-6 flex items-center justify-between text-sm">
                    <button
                        type="button"
                        onClick={resend}
                        disabled={cooldown > 0}
                        className="font-semibold text-[#2563EB] disabled:cursor-not-allowed disabled:text-[#94A3B8]"
                    >
                        {cooldown > 0
                            ? `Resend code (${cooldown}s)`
                            : "Resend code"}
                    </button>

                    <Link href="/login" className="text-[#64748B]">
                        Back to sign in
                    </Link>
                </div>
            </form>
        </AuthCard>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={null}>
            <VerifyForm />
        </Suspense>
    );
}