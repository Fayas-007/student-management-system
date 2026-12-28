"use client";

import { createContext, ReactNode, useContext, useId } from "react";

type FieldInfo = { id: string; describedBy?: string; invalid: boolean; required: boolean };

const FieldContext = createContext<FieldInfo | null>(null);

// The attributes that tie a control to the label, hint and error of the Field around it.
export function useFieldProps() {
  const field = useContext(FieldContext);
  if (!field) return {};

  return {
    id: field.id,
    "aria-describedby": field.describedBy,
    "aria-invalid": field.invalid || undefined,
    "aria-required": field.required || undefined,
  };
}

export function Field({
  label,
  hint,
  error,
  optional = false,
  action,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  // Shown on the right of the label, for example "Forgot password?"
  action?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const note = error || hint;

  return (
    <FieldContext
      value={{
        id,
        describedBy: note ? `${id}-note` : undefined,
        invalid: Boolean(error),
        required: !optional,
      }}
    >
      <div className="min-w-0">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-ui">
          <label htmlFor={id} className="font-medium text-ink">
            {label}
            {optional && <span className="font-normal text-muted"> (optional)</span>}
          </label>
          {action}
        </div>
        {children}
        {note && (
          <p
            id={`${id}-note`}
            className={error ? "mt-1.5 text-ui text-danger" : "mt-1.5 text-ui text-muted"}
          >
            {note}
          </p>
        )}
      </div>
    </FieldContext>
  );
}
