import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./DataTable.module.css";

export function DataTable({ className, ...props }: ComponentProps<"table">) {
  return <table className={mergeClassName(styles["data-table"], className)} {...props} />;
}

export type DataTableHeadProps = ComponentProps<"th"> & {
  // The widest column.
  isWide?: boolean;
};

export function DataTableHead({ isWide, className, scope = "col", ...props }: DataTableHeadProps) {
  return (
    <th className={mergeClassName(isWide ? styles["data-table__wide"] : undefined, className)} scope={scope} {...props} />
  );
}

export type DataTableCellProps = ComponentProps<"td"> & {
  // Column name, shown as the card label on mobile; "Details" and "Created in Odoo" span the card.
  label: string;
  isNowrap?: boolean;
  isError?: boolean;
  // Hidden in the mobile card.
  isEmpty?: boolean;
};

export function DataTableCell({ label, isNowrap, isError, isEmpty, className, ...props }: DataTableCellProps) {
  return (
    <td
      className={mergeClassName(
        isNowrap ? styles["data-table__nowrap"] : undefined,
        isError ? styles["data-table__error"] : undefined,
        isEmpty ? styles["data-table__empty"] : undefined,
        className,
      ) || undefined}
      data-label={label}
      {...props}
    />
  );
}

export type DataTableAppProps = {
  icon: IconComponent;
  children: ReactNode;
};

// Tool or app with its icon.
export function DataTableApp({ icon, children }: DataTableAppProps) {
  return (
    <span className={styles["data-table__app"]}>
      <Icon icon={icon} />
      {children}
    </span>
  );
}

export type ResultProps = {
  icon: IconComponent;
  isFailed?: boolean;
  children: ReactNode;
};

export function Result({ icon, isFailed, children }: ResultProps) {
  return (
    <span className={mergeClassName(styles.result, isFailed ? styles["result--failed"] : undefined)}>
      <Icon icon={icon} />
      {children}
    </span>
  );
}
