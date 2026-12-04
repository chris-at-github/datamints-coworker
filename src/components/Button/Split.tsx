import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Button.module.css";

export type SplitProps = ComponentProps<"div">;

// Server component: split button, an action plus a button for its options
// (design: .button-group); callers pass both buttons directly.
export function Split({ className, ...props }: SplitProps) {
  return <div className={mergeClassName(styles["button-group"], className)} {...props} />;
}
