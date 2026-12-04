import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./CardList.module.css";

export type CardListProps = ComponentProps<"div">;

// List semantics on divs, so rows can be grids.
export function CardList({ className, ...props }: CardListProps) {
  return <div className={mergeClassName(styles["card-list"], className)} role="list" {...props} />;
}

export type CardListItemProps = ComponentProps<"div">;

// One card; child entries (e.g. subtasks) share the card of their parent as a second row.
export function CardListItem({ className, ...props }: CardListItemProps) {
  return <div className={mergeClassName(styles["card-list__item"], className)} role="listitem" {...props} />;
}
