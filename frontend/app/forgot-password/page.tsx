"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { api } from "@/lib/api";
import AuthCard, {
    Alert,
    buttonClass,
    inputClass,
    labelClass,
} from "@/components/AuthCard";

export default function ForgotPasswordPage() {
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            await api("/api/auth/forgot-password", {
                method: "POST",
                body: JSON.stringify({ email: email.trim() }),
            });

            router.push(
                "/reset-password?email=" + encodeURIComponent(email.trim())
            );
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthCard
            title="Forgot password"
            subtitle="Enter your email and we'll send you a 6-digit reset code."
        >
            <form onSubmit={handleSubmit}>
                <label htmlFor="email" className={labelClass}>
                    Email address
                </label>

                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className={inputClass}
                />

                {error && <Alert kind="error">{error}</Alert>}

                <button
                    type="submit"
                    disabled={loading}
                    className={buttonClass}
                >
                    {loading ? "Sending..." : "Send reset code"}
                </button>

                <div className="mt-6 text-center text-sm">
                    <Link href="/login" className="text-[#64748B]">
                        Back to sign in
                    </Link>
                </div>
            </form>
        </AuthCard>
    );
}