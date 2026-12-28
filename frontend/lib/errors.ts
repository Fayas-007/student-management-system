// Text for the user from whatever a request threw.
export function errorMessage(error: unknown, fallback: string) {
  // fetch() throws a TypeError when it gets no answer at all.
  if (error instanceof TypeError) {
    return "Can't reach the server. Check your connection and try again.";
  }

  return error instanceof Error && error.message ? error.message : fallback;
}
