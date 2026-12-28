// Each check returns the message to show, or undefined when the value is fine.

export function required(value: string, message: string) {
  return value.trim() ? undefined : message;
}

export function emailProblem(value: string) {
  if (!value.trim()) return "Enter an email address.";
  return /^\S+@\S+\.\S+$/.test(value.trim()) ? undefined : "Enter a full email address, like name@example.com.";
}

export function newPasswordProblem(value: string) {
  return value.length < 8 ? "Use at least 8 characters." : undefined;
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
