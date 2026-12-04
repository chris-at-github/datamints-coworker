import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Indicator.module.css";

export type IndicatorProps = ComponentProps<"span"> & {
  // Primary when the value is above 0 and waits for the user.
  isPrimary?: boolean;
};

// Counter next to a label; the label of the surrounding element should name what is counted.
export function Indicator({ isPrimary, className, ...props }: IndicatorProps) {
  return (
    <span className={mergeClassName(styles.indicator, isPrimary ? styles["indicator--primary"] : undefined, className)} {...props} />
  );
}
