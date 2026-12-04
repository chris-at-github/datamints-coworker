"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { mergeStateClassName } from "@/lib/class-names";
import { buttonClassName, type ButtonStyleProps } from "./button-class-name";

export type ButtonProps = BaseButton.Props & ButtonStyleProps & {
  // Square button with only an icon; needs an aria-label.
  iconOnly?: boolean;
};

// Client component: merging a function className creates a new function,
// which cannot be passed across the server/client boundary.
export function Button({ variant, size, iconOnly, className, ...props }: ButtonProps) {
  return <BaseButton className={mergeStateClassName(buttonClassName({ variant, size }, iconOnly), className)} {...props} />;
}
