import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  /** When true, the value is rendered in the Instagram accent color. */
  highlight?: boolean;
}

/**
 * A single statistic card. White surface, subtle border, no gradients.
 */
export default function StatCard({ label, value, icon: Icon, highlight }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
          {label}
        </span>
        <Icon
          className={
            highlight
              ? "h-4 w-4 text-instagram"
              : "h-4 w-4 text-neutral-400 dark:text-neutral-500"
          }
          aria-hidden="true"
        />
      </div>
      <p
        className={
          highlight
            ? "mt-3 text-3xl font-semibold tabular-nums text-instagram"
            : "mt-3 text-3xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100"
        }
      >
        {value.toLocaleString()}
      </p>
    </div>
  );
}
