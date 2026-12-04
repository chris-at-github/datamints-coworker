import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, LoaderCircleIcon, RefreshCcwIcon, SparklesIcon } from "lucide-react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import type { EntryStatus as EntryStatusValue } from "./entries";
import styles from "./EntryStatus.module.css";

const STATUSES: Record<EntryStatusValue, { icon: IconComponent; label: string; text: string }> = {
  open: { icon: CircleDashedIcon, label: "Open", text: "Not reviewed yet, or changed since the review" },
  reviewed: { icon: SparklesIcon, label: "AI reviewed", text: "Claude reviewed the current text" },
  transferred: { icon: CircleCheckIcon, label: "Transferred", text: "In Odoo, unchanged since" },
  changed: { icon: RefreshCcwIcon, label: "Changed", text: "Changed since the transfer. Transfer again." },
  error: { icon: CircleAlertIcon, label: "Error", text: "The last transfer failed" },
};

export type EntryStatusProps = {
  status: EntryStatusValue;
  // Message of the failed transfer, shown with the status "error".
  error: string;
  rowNumber: number;
};

// Focusable, so keyboard users get the tooltip as well; screen readers read the text.
export function EntryStatus({ status, error, rowNumber }: EntryStatusProps) {
  const { icon, label, text } = STATUSES[status];
  const description = status === "error" && error ? `${label}: ${error}` : `${label}: ${text}`;

  return (
    <span
      className={mergeClassName(styles["entry-status"], status === "error" ? styles["entry-status--error"] : undefined)}
      tabIndex={0}
      role="img"
      aria-label={`Status, row ${rowNumber}: ${description}`}
      data-tooltip={description}
      data-tooltip-align="end"
    >
      <Icon icon={icon} />
    </span>
  );
}

// The error icon alone, e.g. next to the count of failed transfers.
export function EntryStatusErrorIcon() {
  return (
    <span className={mergeClassName(styles["entry-status"], styles["entry-status--error"])} aria-hidden="true">
      <Icon icon={CircleAlertIcon} />
    </span>
  );
}

// While a review or transfer works on the row.
export function EntryStatusRunning({ label }: { label: string }) {
  return (
    <span className={styles["entry-status"]} role="img" aria-label={label}>
      <Icon icon={LoaderCircleIcon} spin />
    </span>
  );
}
