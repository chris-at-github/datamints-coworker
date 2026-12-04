import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Live.module.css";

export type LiveProps = Omit<ComponentProps<"span">, "children"> & {
  label?: string;
};

// An image for screen readers, so the state is announced.
export function Live({ label = "Active right now", className, ...props }: LiveProps) {
  return <span className={mergeClassName(styles.live, className)} role="img" aria-label={label} {...props} />;
}
