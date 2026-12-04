import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Field.module.css";

// Layout parts without behavior; server-safe.

// Label row with tools on the right; put Field.Label and Field.Tools inside.
export function FieldHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["field__header"], className)} {...props} />;
}

export function FieldTools({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["field__tools"], className)} {...props} />;
}

// Read-only value in field height, e.g. a computed duration.
export function FieldValue({ className, ...props }: ComponentProps<"span">) {
  return <span className={mergeClassName(styles["field__value"], className)} {...props} />;
}

// Several short fields side by side.
export function FieldRow({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["field-row"], className)} {...props} />;
}

export type FieldSetProps = ComponentProps<"fieldset"> & {
  legend: ReactNode;
};

// Group of options, e.g. checkboxes, named by its legend.
export function FieldSet({ legend, className, children, ...props }: FieldSetProps) {
  return (
    <fieldset className={mergeClassName(styles.field, className)} {...props}>
      <legend className={styles["field__label"]}>{legend}</legend>
      {children}
    </fieldset>
  );
}

// Hint inside a Field.Set; Field.Hint needs a Base UI field around it.
export function FieldSetHint({ className, ...props }: ComponentProps<"p">) {
  return <p className={mergeClassName(styles["field__hint"], className)} {...props} />;
}

// Error inside a Field.Set, announced right away; Field.Error needs a Base UI field around it.
export function FieldSetError({ className, ...props }: ComponentProps<"p">) {
  return <p role="alert" className={mergeClassName(styles["field__error"], className)} {...props} />;
}
