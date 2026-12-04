import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Choice.module.css";

export type ChoiceGroupProps = ComponentProps<"div"> & {
  // Names the choice for screen readers, e.g. "Choose the ticket for O-5008".
  "aria-label": string;
};

export function ChoiceGroup({ className, ...props }: ChoiceGroupProps) {
  return <div className={mergeClassName(styles["choice-group"], className)} role="radiogroup" {...props} />;
}

export type ChoiceProps = Omit<ComponentProps<"input">, "type" | "children"> & {
  // Content of the card, e.g. a Ticket with size="small" and without links.
  children: ReactNode;
};

// One card with a native radio input; all choices of a group share the same name.
export function Choice({ className, children, ...props }: ChoiceProps) {
  return (
    <label className={mergeClassName(styles.choice, className)}>
      <input className={styles.choice__input} type="radio" {...props} />
      <span className={styles.choice__body}>{children}</span>
    </label>
  );
}
