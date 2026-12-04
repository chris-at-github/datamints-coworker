import type { IconComponent } from "@/components/Icon/Icon";
import { Button as ClientButton, type ButtonProps as ClientButtonProps } from "./Button";
import { ButtonContent } from "./ButtonContent";
import { ButtonLink } from "./ButtonLink";
import { IconButton } from "./IconButton";
import { IconLink } from "./IconLink";
import { List } from "./List";
import { Split } from "./Split";

export type { ButtonSize, ButtonStyleProps, ButtonVariant } from "./button-class-name";
export type { ButtonLinkProps } from "./ButtonLink";
export type { IconButtonProps } from "./IconButton";
export type { IconLinkProps } from "./IconLink";
export type { ListProps } from "./List";
export type { SplitProps } from "./Split";

export type ButtonProps = ClientButtonProps & {
  // Icon before the text.
  icon?: IconComponent;
  // Replaces the icon by a spinning loader and disables the button.
  isLoading?: boolean;
};

// No "use client": server components cannot access properties of a client
// reference, so List, Split, Icon and the links are attached to a server-safe wrapper instead.
// The icon is rendered here, because a component function cannot be passed to the client Button.
function ButtonRoot({ icon, isLoading, disabled, children, ...props }: ButtonProps) {
  return (
    <ClientButton disabled={disabled || isLoading} {...props}>
      <ButtonContent icon={icon} isLoading={isLoading}>
        {children}
      </ButtonContent>
    </ClientButton>
  );
}

export const Button = Object.assign(ButtonRoot, { List, Split, Icon: IconButton, IconLink, Link: ButtonLink });
