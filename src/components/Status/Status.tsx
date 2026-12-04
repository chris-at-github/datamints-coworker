import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Status.module.css";

export type StatusState = "active" | "pending" | "revoked";

export type StatusProps = ComponentProps<"span"> & {
  state?: StatusState;
};

// The dot is decorative; the text names the state.
export function Status({ state = "active", className, ...props }: StatusProps) {
  return (
    <span
      className={mergeClassName(styles.status, state === "active" ? undefined : styles[`status--${state}`], className)}
      {...props}
    />
  );
}
