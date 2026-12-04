import { CircleAlertIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Alert.module.css";

export type AlertVariant = "default" | "error" | "warning";

const defaultIcons: Record<AlertVariant, IconComponent> = {
  default: InfoIcon,
  error: CircleAlertIcon,
  warning: TriangleAlertIcon,
};

export type AlertProps = ComponentProps<"p"> & {
  variant?: AlertVariant;
  icon?: IconComponent;
};

// An error is announced right away (role="alert"); pass role to change that.
export function Alert({ variant = "default", icon, className, children, ...props }: AlertProps) {
  return (
    <p
      className={mergeClassName(styles.alert, variant === "default" ? undefined : styles[`alert--${variant}`], className)}
      role={variant === "error" ? "alert" : undefined}
      {...props}
    >
      <Icon icon={icon ?? defaultIcons[variant]} />
      <span>{children}</span>
    </p>
  );
}
