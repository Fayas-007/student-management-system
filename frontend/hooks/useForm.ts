"use client";

import { useState } from "react";

type Errors<T> = Partial<Record<keyof T, string>>;

// Form values with inline errors. A field shows its error once the user leaves it
// with something in it, or tries to submit. `validate` returns a message for each wrong field.
export function useForm<T extends object>(initial: T, validate: (values: T) => Errors<T>) {
  const [values, setValues] = useState(initial);
  const [start] = useState(initial);
  const [visited, setVisited] = useState<Partial<Record<keyof T, boolean>>>({});

  const all = validate(values);
  const errors: Errors<T> = {};

  for (const key in all) {
    if (visited[key]) errors[key] = all[key];
  }

  function set<K extends keyof T>(key: K, value: T[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  // An empty field stays quiet until the form is sent. An error here would push the form down
  // under the pointer, and the click that left the field would miss its button.
  function visit(key: keyof T) {
    if (values[key] === "" || values[key] === null) return;

    setVisited((v) => ({ ...v, [key]: true }));
  }

  // Props for a text input, textarea or select.
  function text(key: keyof T & string) {
    return {
      name: key,
      value: String(values[key] ?? ""),
      onChange: (e: { target: { value: string } }) => set(key, e.target.value as T[typeof key]),
      onBlur: () => visit(key),
    };
  }

  // Shows every error, moves to the first wrong field, and says whether the form is valid.
  function check(form?: HTMLElement | null) {
    setVisited(Object.fromEntries(Object.keys(values).map((k) => [k, true])) as typeof visited);

    if (!Object.values(all).some(Boolean)) return true;

    setTimeout(() => form?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    return false;
  }

  // Whether closing the form would lose something.
  const changed = (Object.keys(values) as (keyof T)[]).some((key) => values[key] !== start[key]);

  return { values, errors, changed, set, visit, text, check };
}
