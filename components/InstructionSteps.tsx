import { Download, FileJson, Clock, UploadCloud } from "lucide-react";

/**
 * A static instruction card explaining how to download an Instagram data
 * export. Purely presentational.
 */
const STEPS = [
  {
    icon: Download,
    title: "Open Instagram settings",
    body: "Go to Settings and activity, then Accounts Center, then Your information and permissions, then Download your information.",
  },
  {
    icon: FileJson,
    title: "Request the JSON export",
    body: "Choose Some of your information, select Followers and following, and set the format to JSON (not HTML). Pick the lowest quality to keep the file small.",
  },
  {
    icon: Clock,
    title: "Wait for the email",
    body: "Instagram emails you a download link, usually within a few minutes to a few hours. Download the .zip to your device.",
  },
  {
    icon: UploadCloud,
    title: "Upload it here",
    body: "Drop the .zip above. Everything is processed in your browser, so your data never leaves your device.",
  },
];

export default function InstructionSteps() {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
        How to get your Instagram data
      </h2>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
        It takes about two minutes to request and a short wait for the email.
      </p>

      <ol className="mt-5 space-y-5">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {index < STEPS.length - 1 && (
                  <span className="mt-1 w-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                )}
              </div>
              <div className="pb-1">
                <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  <span className="mr-1.5 text-neutral-400 dark:text-neutral-500">
                    {index + 1}.
                  </span>
                  {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {step.body}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
