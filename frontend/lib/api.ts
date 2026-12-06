const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// If several requests hit 401 together they must share ONE refresh call.
// Refresh tokens rotate, so using the same one twice would log everyone out.
let refreshPromise: Promise<boolean> | null = null;

export function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
}

async function refreshAccessToken(): Promise<boolean> {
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

function refreshOnce(): Promise<boolean> {
    if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

function send(path: string, options: RequestInit): Promise<Response> {
    const token = localStorage.getItem("token");

    return fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",

            ...(token
                ? {
                      Authorization: `Bearer ${token}`,
                  }
                : {}),

            ...options.headers,
        },
    });
}

export async function api<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    let res = await send(path, options);

    // Login/register 401 means "wrong credentials", not "expired token".
    const isCredentialCall =
        path.startsWith("/api/auth/login") ||
        path.startsWith("/api/auth/register");

    if (res.status === 401 && !isCredentialCall) {
        const refreshed = await refreshOnce();

        if (refreshed) {
            res = await send(path, options);
        }

        if (!refreshed || res.status === 401) {
            clearSession();

            if (window.location.pathname !== "/login") {
                window.location.replace("/login");
            }

            throw new Error("Session expired. Please log in again.");
        }
    }

    const text = await res.text();

    if (!res.ok) {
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
                message = text;
            }
        }

        throw new Error(message);
    }

    return (text ? JSON.parse(text) : null) as T;
}