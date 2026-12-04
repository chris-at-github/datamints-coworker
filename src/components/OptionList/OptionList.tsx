import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./OptionList.module.css";

export function OptionList({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={mergeClassName(styles["option-list"], className)} {...props} />;
}

export type OptionProps = Omit<ComponentProps<"button">, "children"> & {
  // Usually a Ticket with size="small" and without links.
  children: ReactNode;
  // E.g. the stage or "Closed", small and grey after the button.
  state?: ReactNode;
  // Small ghost icon buttons and links after the state, e.g. favorite and "Open in Odoo".
  actions?: ReactNode;
  // The ticket chosen now: darker border, aria-current on the button.
  isCurrent?: boolean;
};

// One choice; the button picks it, the actions sit next to it.
export function Option({ children, state, actions, isCurrent, className, type = "button", ...props }: OptionProps) {
  return (
    <li className={mergeClassName(styles.option, isCurrent ? styles["option--current"] : undefined)}>
      <button
        className={mergeClassName(styles["option__button"], className)}
        type={type}
        aria-current={isCurrent ? "true" : undefined}
        {...props}
      >
        {children}
      </button>
      {state && <span className={styles["option__state"]}>{state}</span>}
      {actions}
    </li>
  );
}
