import { InboxIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./EmptyState.module.css";

export type EmptyStateProps = ComponentProps<"div"> & {
  icon?: IconComponent;
};

export function EmptyState({ icon = InboxIcon, className, children, ...props }: EmptyStateProps) {
  return (
    <div className={mergeClassName(styles["empty-state"], className)} {...props}>
      <Icon icon={icon} />
      <span>{children}</span>
    </div>
  );
}
