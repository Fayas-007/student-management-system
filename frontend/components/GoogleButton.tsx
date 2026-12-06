"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { api } from "@/lib/api";

type LoginResponse = {
    token: string;
    refreshToken: string;
    email: string;
    role: string;
};

declare global {
    interface Window {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        google?: any;
    }
}

export default function GoogleButton() {
    const router = useRouter();
    const buttonRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState("");

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    useEffect(() => {
        if (!clientId) return;

        function init() {
            if (!window.google || !buttonRef.current) return;

            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: async (response: { credential: string }) => {
                    setError("");

                    try {
                        const result = await api<LoginResponse>(
                            "/api/auth/google",
                            {
                                method: "POST",
                                body: JSON.stringify({
                                    idToken: response.credential,
                                }),
                            }
                        );

                        localStorage.setItem("token", result.token);
                        localStorage.setItem("refreshToken", result.refreshToken);
                        localStorage.setItem("email", result.email);
                        localStorage.setItem("role", result.role);

                        router.push("/dashboard");
                    } catch (e) {
                        setError(
                            e instanceof Error
                                ? e.message
                                : "Google sign-in failed."
                        );
                    }
                },
            });

            window.google.accounts.id.renderButton(buttonRef.current, {
                theme: "outline",
                size: "large",
                width: 360,
                text: "continue_with",
            });
        }

        if (window.google) {
            init();
            return;
        }

        const existing = document.getElementById("google-gsi");

        if (existing) {
            existing.addEventListener("load", init);
            return () => existing.removeEventListener("load", init);
        }

        const script = document.createElement("script");
        script.id = "google-gsi";
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = init;
        document.body.appendChild(script);
    }, [clientId, router]);

    if (!clientId) {
        return null;
    }

    return (
        <div className="mt-6">
            <div className="mb-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#EEF1F5]" />
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
                    or
                </span>
                <div className="h-px flex-1 bg-[#EEF1F5]" />
            </div>

            <div ref={buttonRef} className="flex justify-center" />

            {error && (
                <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3">
                    <p className="text-sm font-medium leading-5 text-[#B91C1C]">
                        {error}
                    </p>
                </div>
            )}
        </div>
    );
}