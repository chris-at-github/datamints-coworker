import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./InlineBar.module.css";

export type InlineBarProps = ComponentProps<"div">;

export function InlineBar({ className, ...props }: InlineBarProps) {
  return <div className={mergeClassName(styles["inline-bar"], className)} {...props} />;
}
