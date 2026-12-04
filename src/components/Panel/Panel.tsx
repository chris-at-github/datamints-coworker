import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Panel.module.css";

export type PanelProps = ComponentProps<"div"> & {
  theme?: "default" | "muted" | "dark";
};

export function Panel({ theme = "muted", className, ...props }: PanelProps) {
  return <div className={mergeClassName(styles.panel, className)} data-theme={theme} {...props} />;
}
