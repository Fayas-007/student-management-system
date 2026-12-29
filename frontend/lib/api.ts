import { cached, clearCache } from "./cache";

// Empty when the website and the server share one address, as on Vercel.
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

// If several requests hit 401 together they must share ONE refresh call.
// Refresh tokens rotate, so using the same one twice would log everyone out.
let refreshPromise: Promise<boolean> | null = null;

export function clearSession() {
    clearCache();
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
}

async function refreshAccessToken(usedToken: string | null): Promise<boolean> {
    // Another tab has refreshed in the meantime: use its new token.
    const token = localStorage.getItem("token");

    if (token && token !== usedToken) {
        return true;
    }

    const refreshToken = localStorage.getItem("refreshToken");

    if (!refreshToken) {
        return false;
    }

    try {
        const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) {
            return false;
        }

        const data = await res.json();

        localStorage.setItem("token", data.token);
        localStorage.setItem("refreshToken", data.refreshToken);

        return true;
    } catch {
        return false;
    }
}

// All tabs share the refresh token, so they refresh one after the other.
async function refreshInTurn(usedToken: string | null): Promise<boolean> {
    // Browsers have locks only on https and on localhost.
    if (!navigator.locks) {
        return refreshAccessToken(usedToken);
    }

    return await navigator.locks.request(
        "nexora-refresh", () => refreshAccessToken(usedToken));
}

function refreshOnce(usedToken: string | null): Promise<boolean> {
    if (!refreshPromise) {
        refreshPromise = refreshInTurn(usedToken).finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

function send(
    path: string,
    options: RequestInit,
    token: string | null
): Promise<Response> {

    return fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
            // For a form with files the browser sets the type itself.
            ...(options.body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" }),

            ...(token
                ? {
                      Authorization: `Bearer ${token}`,
                  }
                : {}),

            ...options.headers,
        },
    });
}

// Sends the request, refreshes the token once on 401, and throws an Error
// with the server's message when it fails.
async function request(path: string, options: RequestInit): Promise<Response> {
    const usedToken = localStorage.getItem("token");
    let res = await send(path, options, usedToken);

    // Login 401 means "wrong credentials", not "expired token".
    const isCredentialCall = path.startsWith("/api/auth/login");

    if (res.status === 401 && !isCredentialCall) {
        const refreshed = await refreshOnce(usedToken);

        if (refreshed) {
            res = await send(path, options, localStorage.getItem("token"));
        }

        if (!refreshed || res.status === 401) {
            clearSession();

            if (window.location.pathname !== "/login") {
                window.location.replace("/login");
            }

            throw new Error("Session expired. Please log in again.");
        }
    }

    if (!res.ok) {
        const text = await res.text();
        let message = `Request failed (${res.status})`;

        if (text) {
            try {
                const data = JSON.parse(text);

                if (typeof data === "string") {
                    message = data;
                } else if (data.message) {
                    message = data.message;
                } else if (data.error) {
                    message = data.error;
                }
            } catch {
                // Our server answers with JSON. A page of the host means that it is not running.
                message = res.status >= 500
                    ? "The server is not ready yet. Please wait a minute and try again."
                    : text;
            }
        }

        throw new Error(message);
    }

    return res;
}

export async function api<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    // After a change the pages must ask again. Reading a notification changes no page.
    const changes =
        (options.method ?? "GET") !== "GET" &&
        !path.startsWith("/api/notifications");

    try {
        const res = await request(path, options);
        const text = await res.text();

        return (text ? JSON.parse(text) : null) as T;
    } finally {
        if (changes) {
            clearCache();
        }
    }
}

// For the data of a page. Only inside useLoad(): it may give the last answer first, and
// useLoad() then shows the new one when it arrives. A form that starts with loaded values
// must use api(), so that it never starts with old ones.
export async function read<T>(path: string): Promise<T> {
    const user = localStorage.getItem("email");
    const text = await cached(`${user} ${path}`, async () =>
        (await request(path, {})).text()
    );

    return (text ? JSON.parse(text) : null) as T;
}

// Files need the login token, so a plain link cannot be used.
export async function download(path: string, fileName: string): Promise<void> {
    const res = await request(path, {});
    const url = URL.createObjectURL(await res.blob());

    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();

    // Give the browser time to start the download first.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// A free host stops the server when nobody uses it. The answer does not matter, but it is
// read to the end: otherwise the browser keeps the connection busy.
export function wakeServer(): void {
    fetch(`${BASE_URL}/api/health`).then((res) => res.text()).catch(() => {});
}
