import type { ComponentProps } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Tag.module.css";

// Quiet is the default for hints; primary only in exceptions.
export type TagVariant = "default" | "quiet" | "primary";

export type TagProps = ComponentProps<"span"> & {
  variant?: TagVariant;
  icon?: IconComponent;
};

export function Tag({ variant = "default", icon, className, children, ...props }: TagProps) {
  return (
    <span
      className={mergeClassName(styles.tag, variant === "default" ? undefined : styles[`tag--${variant}`], className)}
      {...props}
    >
      {icon && <Icon icon={icon} />}
      {children}
    </span>
  );
}
