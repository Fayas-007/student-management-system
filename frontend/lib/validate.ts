// Each check returns the message to show, or undefined when the value is fine.
// The server checks the same rules in backend/.../validation/Rules.java. Change both.

export function required(value: string, message: string) {
  return value.trim() ? undefined : message;
}

export function emailProblem(value: string) {
  if (!value.trim()) return "Enter an email address.";
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim())
    ? undefined
    : "Enter a full email address, like name@example.com.";
}

export function newPasswordProblem(value: string, email = "") {
  if (value.length < 8) return "Use at least 8 characters.";
  if (!value.trim()) return "Use letters and numbers, not only spaces.";
  // The server can only use 72 bytes, and some letters take more than one.
  if (new TextEncoder().encode(value).length > 72) return "This password is too long.";
  if (new Set(value).size < 4) return "This is too easy to guess. Use more different characters.";
  if (email && value.toLowerCase() === email.trim().toLowerCase()) return "The password can't be the email address.";
}

// Names of people: letters of any language, spaces, dots, apostrophes and hyphens.
export function nameProblem(value: string, missing?: string) {
  if (!value.trim()) return missing;
  return /^(?=.*\p{L})[\p{L}\p{M}\u200C\u200D .,'\u2019()-]+$/u.test(value.trim())
    ? undefined
    : "Use only letters, spaces, dots and hyphens.";
}

export function phoneProblem(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return !value.trim() || (/^\+?[0-9 ()-]+$/.test(value.trim()) && digits >= 7 && digits <= 15)
    ? undefined
    : "Enter a phone number with 7 to 15 digits, like 077 123 4567.";
}

// Titles and names of things: not only symbols.
export function titleProblem(value: string, missing: string) {
  if (!value.trim()) return missing;
  return /[\p{L}\p{N}]/u.test(value) ? undefined : "Use at least one letter or number.";
}

// Short codes, such as CS101 or HND-IT.
export function shortCodeProblem(value: string) {
  if (!value.trim()) return "Enter a code.";
  return /^[\p{L}\p{N}][\p{L}\p{N} ._/-]*$/u.test(value.trim())
    ? undefined
    : "Use letters, numbers, spaces, dots, hyphens and slashes. Start with a letter or number.";
}

export function repeatProblem(value: string, password: string) {
  if (!value) return "Enter the password again.";
  return value === password ? undefined : "The two passwords are not the same.";
}

export function codeProblem(value: string) {
  return /^\d{6}$/.test(value) ? undefined : "Enter the 6 digits from the email.";
}

export function wholeNumber(value: string, min: number, max: number) {
  const n = Number(value);
  return value.trim() && Number.isInteger(n) && n >= min && n <= max
    ? undefined
    : `Enter a whole number from ${min} to ${max}.`;
}

// Marks and weights: up to two decimals.
export function decimal(value: string, min: number, max: number) {
  const n = Number(value);
  return /^\d+(\.\d{1,2})?$/.test(value.trim()) && n >= min && n <= max
    ? undefined
    : `Enter a number from ${min} to ${max}.`;
}
