import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./DetailHeader.module.css";

export type DetailHeaderProps = ComponentProps<"header"> & {
  // Usually a BackLink.
  back?: ReactNode;
  // Usually a large Ticket cell whose title is the <h1>.
  ticket: ReactNode;
  actions?: ReactNode;
  // Below ticket and actions, e.g. a choice of tickets or an error of an action.
  children?: ReactNode;
};

export function DetailHeader({ back, ticket, actions, className, children, ...props }: DetailHeaderProps) {
  return (
    <header className={mergeClassName(styles["detail-header"], className)} {...props}>
      {back}
      <div className={styles["detail-header__main"]}>
        <div className={styles["detail-header__ticket"]}>{ticket}</div>
        {actions && <div className={styles["detail-header__actions"]}>{actions}</div>}
      </div>
      {children}
    </header>
  );
}
