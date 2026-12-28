"use client";

import { FileText, X } from "lucide-react";
import { DragEvent, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { formatSize } from "@/lib/format";
import { Button, IconButton } from "./Button";
import { useFieldProps } from "./Field";

// Collects files. The page uploads them.
export function FileDropzone({
  files,
  onChange,
  extensions,
  maxSizeMb = 10,
  maxFiles = 5,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  // For example [".pdf", ".docx"]
  extensions: string[];
  maxSizeMb?: number;
  maxFiles?: number;
  disabled?: boolean;
}) {
  const { "aria-describedby": describedBy, ...field } = useFieldProps();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  function add(list: FileList | null) {
    const next = [...files];
    const wrong: string[] = [];

    for (const file of list ?? []) {
      if (!extensions.some((x) => file.name.toLowerCase().endsWith(x))) {
        wrong.push(`${file.name} is not an allowed type.`);
      } else if (file.size > maxSizeMb * 1024 * 1024) {
        wrong.push(`${file.name} is larger than ${maxSizeMb} MB.`);
      } else if (next.some((f) => f.name === file.name)) {
        wrong.push(`${file.name} is already in the list.`);
      } else if (next.length >= maxFiles) {
        wrong.push(`${file.name} was not added. The limit is ${maxFiles} files.`);
      } else {
        next.push(file);
      }
    }

    setProblems(wrong);
    if (next.length > files.length) onChange(next);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    if (!disabled) add(e.dataTransfer.files);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cx(
          "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-panel border border-dashed px-4 py-4 text-sm transition-colors",
          over && !disabled ? "border-accent bg-accent-soft" : "border-line-strong bg-surface"
        )}
      >
        <Button {...field} aria-describedby={describedBy} disabled={disabled} onClick={() => input.current?.click()}>
          Choose files
        </Button>
        <p className="min-w-0 flex-1 basis-48 text-ui text-muted">
          <span className="max-md:hidden">Or drop them here. </span>
          {extensions.map((x) => x.slice(1).toUpperCase()).join(", ")}, up to {maxSizeMb} MB each.
        </p>
        <input
          ref={input}
          type="file"
          multiple={maxFiles > 1}
          accept={extensions.join(",")}
          tabIndex={-1}
          aria-hidden
          className="hidden"
          onChange={(e) => {
            add(e.target.files);
            // So that choosing the same file again still counts as a change.
            e.target.value = "";
          }}
        />
      </div>

      {problems.length > 0 && (
        <ul role="alert" className="mt-2 space-y-0.5 text-ui text-danger">
          {problems.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-panel border border-line bg-surface">
          {files.map((file) => (
            <li key={file.name} className="flex items-center gap-3 py-1 pr-1.5 pl-4 text-sm">
              <FileText aria-hidden className="size-4 shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="text-ui text-muted tabular-nums">{formatSize(file.size)}</span>
              <IconButton
                label={`Remove ${file.name}`}
                disabled={disabled}
                onClick={() => onChange(files.filter((f) => f !== file))}
              >
                <X />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
