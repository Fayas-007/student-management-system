"use client";

import { Download, FileText, X } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/Button";
import { download } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatSize } from "@/lib/format";
import type { FileInfo } from "@/lib/types";

// Files to download. With onRemove, each file also has a button to take it away.
export function FileList({ files, onRemove }: { files: FileInfo[]; onRemove?: (file: FileInfo) => void }) {
  const [error, setError] = useState("");

  async function open(file: FileInfo) {
    setError("");

    try {
      await download(`/api/files/${file.id}`, file.name);
    } catch (e) {
      setError(errorMessage(e, "The file could not be downloaded."));
    }
  }

  if (files.length === 0) return null;

  return (
    <div>
      <ul aria-label="Files" className="divide-y divide-line rounded-panel border border-line bg-surface text-sm">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-1 pr-1.5">
            <button
              type="button"
              onClick={() => open(file)}
              className="group flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-control pl-4 text-left"
            >
              <FileText aria-hidden className="size-4 shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate font-medium text-accent group-hover:underline">{file.name}</span>
              <span className="text-ui text-muted tabular-nums">{formatSize(file.sizeBytes)}</span>
              <Download aria-hidden className="mr-2 size-4 shrink-0 text-muted" />
            </button>
            {onRemove && (
              <IconButton label={`Remove ${file.name}`} onClick={() => onRemove(file)}>
                <X />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-1.5 text-ui text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
