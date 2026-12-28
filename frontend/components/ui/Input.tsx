"use client";

import { ChevronDown, Eye, EyeOff, Search, X } from "lucide-react";
import { ComponentProps, useState } from "react";
import { cx } from "@/lib/cx";
import { IconButton } from "./Button";
import { useFieldProps } from "./Field";

// 16px text on phones: iOS zooms the page into anything smaller.
export const controlClass =
  "w-full rounded-control border border-line-strong bg-surface text-sm text-ink transition-colors max-md:text-base " +
  "hover:border-subtle focus:border-accent focus:outline-2 focus:outline-offset-0 focus:outline-accent " +
  "aria-invalid:border-danger aria-invalid:focus:outline-danger " +
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-wash disabled:text-muted";

const oneLine = "h-9 px-3 max-md:h-10";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...useFieldProps()} {...props} className={cx(controlClass, oneLine, className)} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={4}
      {...useFieldProps()}
      {...props}
      className={cx(controlClass, "block px-3 py-2", className)}
    />
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className={cx("relative", className)}>
      <select
        {...useFieldProps()}
        {...props}
        className={cx(controlClass, oneLine, "appearance-none truncate pr-9")}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
}

export function PasswordInput(props: Omit<ComponentProps<"input">, "type" | "className">) {
  const [shown, setShown] = useState(false);

  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pr-11" />
      <IconButton
        label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 my-auto"
      >
        {shown ? <EyeOff /> : <Eye />}
      </IconButton>
    </div>
  );
}

export function SearchField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cx("relative w-full sm:w-72", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <IconButton
          label="Clear search"
          onClick={() => onChange("")}
          className="absolute top-0 right-0"
        >
          <X />
        </IconButton>
      )}
    </div>
  );
}
