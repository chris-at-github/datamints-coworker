import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Notice.module.css";

export type NoticeProps = ComponentProps<"div"> & {
  icon?: IconComponent;
  text: ReactNode;
};

// children are the actions, e.g. a button.
export function Notice({ icon, text, className, children, ...props }: NoticeProps) {
  return (
    <div className={mergeClassName(styles.notice, className)} {...props}>
      <span className={styles["notice__text"]}>
        {icon && <Icon icon={icon} />}
        {text}
      </span>
      {children}
    </div>
  );
}
