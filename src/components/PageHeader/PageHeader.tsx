import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./PageHeader.module.css";

export type PageHeaderProps = Omit<ComponentProps<"header">, "title"> & {
  // Content of the <h1>.
  title?: ReactNode;
  lede?: ReactNode;
  // Instead of title and lede, e.g. the date pager, which holds its <h1> (PageHeaderTitle) itself.
  text?: ReactNode;
  actions?: ReactNode;
};

// The <h1> of the page header, for a text part that places it itself.
export function PageHeaderTitle({ className, ...props }: ComponentProps<"h1">) {
  return <h1 className={mergeClassName(styles["page-header__title"], className)} {...props} />;
}

export function PageHeader({ title, lede, text, actions, className, ...props }: PageHeaderProps) {
  return (
    <header className={mergeClassName(styles["page-header"], className)} {...props}>
      <div className={styles["page-header__text"]}>
        {text ?? (
          <>
            <PageHeaderTitle>{title}</PageHeaderTitle>
            {lede && <p className={styles["page-header__lede"]}>{lede}</p>}
          </>
        )}
      </div>
      {actions && <div className={styles["page-header__actions"]}>{actions}</div>}
    </header>
  );
}
