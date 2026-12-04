import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./PageHeader.module.css";

export type PageHeaderProps = Omit<ComponentProps<"header">, "title"> & {
  // Content of the <h1>; may hold more than text, e.g. the date pager.
  title: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
};

export function PageHeader({ title, lede, actions, className, ...props }: PageHeaderProps) {
  return (
    <header className={mergeClassName(styles["page-header"], className)} {...props}>
      <div className={styles["page-header__text"]}>
        <h1 className={styles["page-header__title"]}>{title}</h1>
        {lede && <p className={styles["page-header__lede"]}>{lede}</p>}
      </div>
      {actions && <div className={styles["page-header__actions"]}>{actions}</div>}
    </header>
  );
}
