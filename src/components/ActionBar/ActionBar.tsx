import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./ActionBar.module.css";

export type ActionBarProps = ComponentProps<"div"> & {
  // panel: inside the narrow panel of a ListSection, whose padding is smaller.
  placement?: "default" | "panel";
};

export function ActionBar({ placement = "default", className, ...props }: ActionBarProps) {
  return (
    <div
      className={mergeClassName(styles["action-bar"], placement === "panel" ? styles["action-bar--panel"] : undefined, className)}
      {...props}
    />
  );
}

// Pushes the following actions to the right end.
export function ActionBarSpacer() {
  return <span className={styles["action-bar__spacer"]} />;
}

export function ActionBarNote({ className, ...props }: ComponentProps<"span">) {
  return <span className={mergeClassName(styles["action-bar__note"], className)} {...props} />;
}
