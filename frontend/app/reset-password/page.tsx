"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { api } from "@/lib/api";
import AuthCard, {
    Alert,
    buttonClass,
    inputClass,
    labelClass,
} from "@/components/AuthCard";

function ResetForm() {
    const router = useRouter();
    const params = useSearchParams();

    const [email, setEmail] = useState(params.get("email") ?? "");
    const [code, setCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");

        if (newPassword.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            await api("/api/auth/reset-password", {
                method: "POST",
                body: JSON.stringify({
                    email: email.trim(),
                    code: code.trim(),
                    newPassword,
                }),
            });

            router.push("/login?reset=1");
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Could not reset password."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthCard
            title="Reset password"
            subtitle="Enter the code from your email and choose a new password."
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label htmlFor="email" className={labelClass}>
                        Email address
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        className={inputClass}
                    />
                </div>

                <div>
                    <label htmlFor="code" className={labelClass}>
                        Reset code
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
                </div>

                <div>
                    <label htmlFor="newPassword" className={labelClass}>
                        New password
                    </label>
                    <input
                        id="newPassword"
                        type="password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        autoComplete="new-password"
                        required
                        className={inputClass}
                    />
                </div>

                <div>
                    <label htmlFor="confirmPassword" className={labelClass}>
                        Confirm new password
                    </label>
                    <input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(event) =>
                            setConfirmPassword(event.target.value)
                        }
                        autoComplete="new-password"
                        required
                        className={inputClass}
                    />
                </div>

                {error && <Alert kind="error">{error}</Alert>}

                <button
                    type="submit"
                    disabled={loading || code.length !== 6}
                    className={buttonClass}
                >
                    {loading ? "Resetting..." : "Reset password"}
                </button>

                <div className="text-center text-sm">
                    <Link href="/login" className="text-[#64748B]">
                        Back to sign in
                    </Link>
                </div>
            </form>
        </AuthCard>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={null}>
            <ResetForm />
        </Suspense>
    );
}