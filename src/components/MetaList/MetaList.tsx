import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./MetaList.module.css";

export function MetaList({ className, ...props }: ComponentProps<"dl">) {
  return <dl className={mergeClassName(styles["meta-list"], className)} {...props} />;
}

export type MetaListItemProps = {
  term: ReactNode;
  children: ReactNode;
};

export function MetaListItem({ term, children }: MetaListItemProps) {
  return (
    <div className={styles["meta-list__item"]}>
      <dt className={styles["meta-list__term"]}>{term}</dt>
      <dd className={styles["meta-list__value"]}>{children}</dd>
    </div>
  );
}
