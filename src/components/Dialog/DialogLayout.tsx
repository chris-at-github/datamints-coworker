import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Dialog.module.css";

// Layout parts without behavior, shared by Dialog and AlertDialog; server-safe.

// Wraps header, body and footer when the dialog submits a form.
export function DialogForm({ className, ...props }: ComponentProps<"form">) {
  return <form className={mergeClassName(styles["dialog__form"], className)} {...props} />;
}

export type DialogBodyProps = ComponentProps<"div"> & {
  // One column, e.g. a form or a list.
  isSingle?: boolean;
};

// The only part that scrolls; muted like the footer.
export function DialogBody({ isSingle, className, ...props }: DialogBodyProps) {
  return (
    <div
      className={mergeClassName(styles["dialog__body"], isSingle ? styles["dialog__body--single"] : undefined, className)}
      data-theme="muted"
      {...props}
    />
  );
}

export function DialogMain({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["dialog__main"], className)} {...props} />;
}

export function DialogAside({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["dialog__aside"], className)} {...props} />;
}

// Across both columns, with a ruler.
export function DialogWide({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["dialog__wide"], className)} {...props} />;
}

export function DialogToolbar({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["dialog__toolbar"], className)} {...props} />;
}

// Between body and footer, e.g. an Alert after a failed action.
export function DialogError({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["dialog__error"], className)} data-theme="muted" {...props} />;
}

export type DialogFooterProps = ComponentProps<"footer"> & {
  // Same theme as the body; a small dialog without body keeps the white footer.
  theme?: "muted" | "default";
};

export function DialogFooter({ theme = "muted", className, ...props }: DialogFooterProps) {
  return <footer className={mergeClassName(styles["dialog__footer"], className)} data-theme={theme} {...props} />;
}

// Elements on the left of the footer, e.g. previous / next.
export function DialogFooterStart({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["dialog__footer-start"], className)} {...props} />;
}
