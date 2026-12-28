"use client";

import { Input } from "@/components/ui/Input";

// The 6-digit code from an email.
export function CodeInput({
  value,
  onChange,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  return (
    <Input
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="123456"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      onBlur={onBlur}
      className="tracking-[0.3em] tabular-nums"
    />
  );
}
