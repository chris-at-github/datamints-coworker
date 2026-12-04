import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./RecipientList.module.css";

export function RecipientList({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={mergeClassName(styles["recipient-list"], className)} {...props} />;
}

export type RecipientListItemProps = {
  name: ReactNode;
  email?: string;
  // E.g. "· Odoo inbox only".
  note?: ReactNode;
};

export function RecipientListItem({ name, email, note }: RecipientListItemProps) {
  return (
    <li className={styles.recipient}>
      <span className={styles["recipient__name"]}>{name}</span>
      {email ? (
        <span className={styles["recipient__email"]}>&lt;{email}&gt;</span>
      ) : (
        <em className={styles["recipient__note"]}>no email address</em>
      )}
      {note && <span className={styles["recipient__note"]}>{note}</span>}
    </li>
  );
}
