import { ChevronRightIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/Icon/Icon";
import { Indicator } from "@/components/Indicator/Indicator";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Collapsible.module.css";

export type CollapsibleProps = Omit<ComponentProps<"details">, "title"> & {
  // Heading of the section, as large as a list section heading; no explanation.
  summary: ReactNode;
  count?: number;
  isCountPrimary?: boolean;
};

// Native <details> in theme muted: opens without JavaScript, keyboard and screen readers included.
export function Collapsible({ summary, count, isCountPrimary, className, children, ...props }: CollapsibleProps) {
  return (
    <details className={mergeClassName(styles.collapsible, className)} data-theme="muted" {...props}>
      <summary className={styles.collapsible__summary}>
        <Icon icon={ChevronRightIcon} className={styles.collapsible__chevron} />
        <span>{summary}</span>
        {count !== undefined && <Indicator isPrimary={isCountPrimary}>{count}</Indicator>}
      </summary>
      <div className={styles.collapsible__content}>{children}</div>
    </details>
  );
}
