import Link from "next/link";
import type { ComponentProps } from "react";
import type { IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import { buttonClassName, type ButtonStyleProps } from "./button-class-name";
import { ButtonContent } from "./ButtonContent";

export type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleProps & {
  icon?: IconComponent;
};

// A real link with text in the look of Button, for navigation like "New";
// a Button with render={<a>} would be announced as a button (see docs/guides/base-ui.md).
export function ButtonLink({ variant, size, icon, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={mergeClassName(buttonClassName({ variant, size }), className)} {...props}>
      <ButtonContent icon={icon}>{children}</ButtonContent>
    </Link>
  );
}
