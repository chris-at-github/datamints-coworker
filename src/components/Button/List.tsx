import { Children, type ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Button.module.css";

export type ListProps = ComponentProps<"ul">;

// Server component: renders a list and wraps every child in a list item,
// so callers pass buttons directly.
export function List({ className, children, ...props }: ListProps) {
  return (
    <ul className={mergeClassName(styles["button-list"], className)} {...props}>
      {Children.map(children, (child) =>
        child === null || child === undefined || typeof child === "boolean" ? null : <li>{child}</li>,
      )}
    </ul>
  );
}
