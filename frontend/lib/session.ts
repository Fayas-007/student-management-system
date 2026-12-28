import { setStoredValue } from "@/hooks/useStoredValue";

export type LoginResponse = {
  token: string;
  refreshToken: string;
  email: string;
  role: string;
};

// The person proved who they are, but an administrator has not approved the account yet.
export function mustWait(error: unknown) {
  return error instanceof Error && error.message === "ACCOUNT_NOT_APPROVED";
}

export const waitingPage = "/waiting-approval";

export function saveSession(session: LoginResponse) {
  setStoredValue("refreshToken", session.refreshToken);
  setStoredValue("email", session.email);
  setStoredValue("role", session.role);
  setStoredValue("token", session.token);
}
