import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Composer.module.css";

export function Composer({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles.composer, className)} {...props} />;
}

// Above the composer, e.g. the SectionHeading and a hint.
export function ComposerHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["composer__header"], className)} {...props} />;
}

// Two columns on the desktop, one on mobile.
export function ComposerColumns({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["composer__columns"], className)} {...props} />;
}

// Part of the form, starting with a subtle ruler.
export function ComposerGroup({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["composer__group"], className)} {...props} />;
}

export function ComposerToolbar({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["composer__toolbar"], className)} {...props} />;
}
