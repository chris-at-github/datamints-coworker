import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Picker.module.css";

// Body of the Ticket Picker dialog in the muted theme: PickerNavigation and PickerContent.
export function Picker({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles.picker, className)} data-theme="muted" {...props} />;
}

// Holds NavigationGroup with variant="picker".
export function PickerNavigation({ className, "aria-label": label = "Where to look", ...props }: ComponentProps<"nav">) {
  return <nav className={mergeClassName(styles["picker__navigation"], className)} aria-label={label} {...props} />;
}

export function PickerContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["picker__content"], className)} {...props} />;
}

export function PickerHeading({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={mergeClassName(styles["picker__heading"], className)} {...props} />;
}

// The search input first, then e.g. a Segmented.
export function PickerToolbar({ className, ...props }: ComponentProps<"div">) {
  return <div className={mergeClassName(styles["picker__toolbar"], className)} {...props} />;
}

// Above a part of the list, e.g. "Pinned".
export function PickerGroupLabel({ className, ...props }: ComponentProps<"p">) {
  return <p className={mergeClassName(styles["picker__group-label"], className)} {...props} />;
}

export function PickerHint({ className, ...props }: ComponentProps<"p">) {
  return <p className={mergeClassName(styles["picker__hint"], className)} {...props} />;
}
