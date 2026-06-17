import { Instagram, ShieldCheck, Zap, EyeOff } from "lucide-react";
import UploadZone from "@/components/UploadZone";
import InstructionSteps from "@/components/InstructionSteps";
import ThemeToggle from "@/components/ThemeToggle";

/**
 * Landing page: a clean upload UI plus instructions for getting the data.
 */
export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-instagram text-white">
            <Instagram className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Unfollowers</span>
        </div>
        <ThemeToggle />
      </header>

      {/* Hero */}
      <section className="mx-auto mt-12 max-w-2xl text-center sm:mt-16">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          See who doesn&apos;t follow you back
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-neutral-500 dark:text-neutral-400">
          Upload your Instagram data export and instantly find the accounts you
          follow that don&apos;t follow you back. Everything runs in your browser.
        </p>

        {/* Trust badges */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-500" aria-hidden="true" />
            100% private
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-4 w-4" aria-hidden="true" />
            No login needed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <EyeOff className="h-4 w-4" aria-hidden="true" />
            Nothing uploaded
          </span>
        </div>
      </section>

      {/* Upload + instructions */}
      <section className="mx-auto mt-10 grid max-w-3xl gap-6">
        <UploadZone />
        <InstructionSteps />
      </section>

      {/* Footer */}
      <footer className="mx-auto mt-12 max-w-3xl text-center text-xs text-neutral-400 dark:text-neutral-600">
        Unfollowers is not affiliated with Instagram or Meta. Your data is
        processed entirely on your device and never sent to any server.
      </footer>
    </main>
  );
}
