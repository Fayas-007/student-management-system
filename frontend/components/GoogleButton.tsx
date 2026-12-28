"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Alert } from "@/components/ui/Alert";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { type LoginResponse, mustWait, saveSession, waitingPage } from "@/lib/session";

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

                        saveSession(result);
                        router.push("/dashboard");
                    } catch (e) {
                        if (mustWait(e)) {
                            router.push(waitingPage);
                            return;
                        }

                        setError(errorMessage(e, "Google sign-in failed. Try again."));
                    }
                },
            });

            window.google.accounts.id.renderButton(buttonRef.current, {
                theme: "outline",
                size: "large",
                // Google allows 200 to 400. A phone has less room than that.
                width: Math.max(200, Math.min(400, buttonRef.current.clientWidth)),
                text: "continue_with",
                locale: "en",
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
        script.src = "https://accounts.google.com/gsi/client?hl=en";
        script.async = true;
        script.defer = true;
        script.onload = init;
        document.body.appendChild(script);
    }, [clientId, router]);

    if (!clientId) {
        return null;
    }

    return (
        <div className="mt-5">
            <div className="mb-5 flex items-center gap-3 text-ui text-muted">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
            </div>

            <div ref={buttonRef} className="flex justify-center" />

            {error && (
                <div className="mt-4">
                    <Alert>{error}</Alert>
                </div>
            )}
        </div>
    );
}
