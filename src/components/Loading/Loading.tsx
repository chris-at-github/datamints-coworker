import { LoaderCircleIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Loading.module.css";

export type LoadingProps = ComponentProps<"p">;

// role="status" announces the text once when it appears.
export function Loading({ className, children, ...props }: LoadingProps) {
  return (
    <p className={mergeClassName(styles.loading, className)} role="status" {...props}>
      <Icon icon={LoaderCircleIcon} spin />
      {children}
    </p>
  );
}
