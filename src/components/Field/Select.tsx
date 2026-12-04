"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { ChevronDownIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Field.module.css";

export type SelectProps = Omit<ComponentProps<"select">, "size"> & {
  // Small: compact with the native arrow, e.g. in a toolbar.
  size?: "default" | "small";
};

// Native <select>: the system list works with keyboard and screen readers on every device.
// Rendered through Field.Control, so a Field.Label around it names it.
export function Select({ size = "default", className, children, ...props }: SelectProps) {
  const select = (
    <BaseField.Control
      className={mergeClassName(styles.select, size === "small" ? styles["select--small"] : undefined, className)}
      render={<select>{children}</select>}
      {...(props as BaseField.Control.Props)}
    />
  );

  if (size === "small") return select;

  return (
    <span className={styles["select-field"]}>
      {select}
      <Icon icon={ChevronDownIcon} className={styles["select-field__icon"]} />
    </span>
  );
}
