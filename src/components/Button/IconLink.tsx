import Link from "next/link";
import type { ComponentProps } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import { buttonClassName, type ButtonStyleProps } from "./button-class-name";

export type IconLinkProps = Omit<ComponentProps<typeof Link>, "children"> & ButtonStyleProps & {
  icon: IconComponent;
};

// A real link in the look of Button.Icon, for navigation; a Button with
// render={<a>} would be announced as a button (see docs/guides/base-ui.md).
// Icon-only links need an aria-label and should get a data-tooltip.
export function IconLink({ icon, variant, size, className, ...props }: IconLinkProps) {
  return (
    <Link className={mergeClassName(buttonClassName({ variant, size }, true), className)} {...props}>
      <Icon icon={icon} />
    </Link>
  );
}
