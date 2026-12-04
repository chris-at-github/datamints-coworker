import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./BackLink.module.css";

export type BackLinkProps = ComponentProps<typeof Link>;

export function BackLink({ className, children, ...props }: BackLinkProps) {
  return (
    <Link className={mergeClassName(styles["back-link"], className)} {...props}>
      <Icon icon={ArrowLeftIcon} />
      {children}
    </Link>
  );
}

export type BackButtonProps = ComponentProps<"button">;

// Same look for a step back without a URL, e.g. inside a dialog.
export function BackButton({ className, children, type = "button", ...props }: BackButtonProps) {
  return (
    <button className={mergeClassName(styles["back-link"], className)} type={type} {...props}>
      <Icon icon={ArrowLeftIcon} />
      {children}
    </button>
  );
}
