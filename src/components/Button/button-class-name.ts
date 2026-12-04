import { mergeClassName } from "@/lib/class-names";
import styles from "./Button.module.css";

// Default is gray; primary only for the main action of an area; ghost is transparent until
// hover or focus; danger only for the confirming step, e.g. "Revoke?".
export type ButtonVariant = "default" | "primary" | "ghost" | "danger";

// Small buttons in list rows, table cells and next to labels.
export type ButtonSize = "default" | "small";

export type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

// Shared by buttons and links in the look of a button.
export function buttonClassName({ variant = "default", size = "default" }: ButtonStyleProps, iconOnly = false) {
  return mergeClassName(
    styles.button,
    variant === "default" ? undefined : styles[`button--${variant}`],
    size === "small" ? styles["button--small"] : undefined,
    iconOnly ? styles["button--icon"] : undefined,
  );
}
