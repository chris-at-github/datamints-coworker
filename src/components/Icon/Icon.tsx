import type { ComponentProps, ComponentType } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Icon.module.css";

// Any component rendering an svg with its props: lucide icons today,
// own icon components later.
export type IconComponent = ComponentType<ComponentProps<"svg">>;

export type IconProps = ComponentProps<"svg"> & {
  icon: IconComponent;
  // Filled shape, e.g. the star of a favorite.
  filled?: boolean;
  // Primary color, e.g. for an entry that waits for the user.
  attention?: boolean;
  // Rotates, e.g. loader-circle while an action runs.
  spin?: boolean;
};

// Decorative by default: the surrounding element provides the accessible name.
export function Icon({ icon: IconSvg, filled, attention, spin, className, ...props }: IconProps) {
  return (
    <IconSvg
      aria-hidden="true"
      focusable="false"
      className={mergeClassName(
        styles.icon,
        filled ? styles["icon--filled"] : undefined,
        attention ? styles["icon--attention"] : undefined,
        spin ? styles["icon--spin"] : undefined,
        className,
      )}
      {...props}
    />
  );
}
