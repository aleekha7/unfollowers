"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import { parseInstagramZip, InstagramParseError } from "@/lib/parseInstagram";

/** sessionStorage key used to hand the parse result to the results page. */
export const RESULT_STORAGE_KEY = "unfollowers:result";

export default function UploadZone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Parse the selected file and, on success, stash the result in
   * sessionStorage before navigating to the dashboard. We use sessionStorage
   * (not a query string or global) so the potentially large list survives the
   * navigation without ever touching the network.
   */
  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsParsing(true);
      try {
        const result = await parseInstagramZip(file);

        if (result.notFollowingBack.length === 0 && result.following === 0) {
          setError(
            "We opened your export but found no accounts in your following list. Double-check you selected Followers and following in the JSON format."
          );
          setIsParsing(false);
          return;
        }

        sessionStorage.setItem(RESULT_STORAGE_KEY, JSON.stringify(result));
        router.push("/results");
      } catch (err) {
        const message =
          err instanceof InstagramParseError
            ? err.message
            : "Something went wrong while reading that file. Please try again.";
        setError(message);
        setIsParsing(false);
      }
    },
    [router]
  );

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) handleFile(file);
      // Reset so selecting the same file again still fires onChange.
      event.target.value = "";
    },
    [handleFile]
  );

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload your Instagram data zip file"
        aria-busy={isParsing}
        onClick={() => !isParsing && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isParsing) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isParsing) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={[
          "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-instagram focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-950",
          isParsing ? "cursor-wait opacity-80" : "",
          isDragging
            ? "border-instagram bg-instagram/5"
            : "border-neutral-300 bg-white hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-neutral-600",
        ].join(" ")}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          className="hidden"
          onChange={onSelect}
        />

        {isParsing ? (
          <>
            <Loader2 className="h-9 w-9 animate-spin text-instagram" aria-hidden="true" />
            <p className="mt-4 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Reading your export in your browser...
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Larger exports can take a few seconds.
            </p>
          </>
        ) : (
          <>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
              <UploadCloud className="h-6 w-6 text-neutral-600 dark:text-neutral-300" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Drag and drop your Instagram .zip here
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              or click to browse your files
            </p>

            {/* Primary CTA — the only place we use the Instagram accent. */}
            <span className="mt-5 inline-flex items-center rounded-lg bg-instagram px-4 py-2 text-sm font-semibold text-white shadow-sm">
              Choose file
            </span>
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      <p className="mt-4 flex items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-500" aria-hidden="true" />
        Your data never leaves your device. Nothing is uploaded.
      </p>
    </div>
  );
}
