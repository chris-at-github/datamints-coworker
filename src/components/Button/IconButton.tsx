import type { IconComponent } from "@/components/Icon/Icon";
import { Button, type ButtonProps } from "./Button";
import type { ButtonStyleProps } from "./button-class-name";
import { ButtonContent } from "./ButtonContent";

export type IconButtonProps = Omit<ButtonProps, "children" | "className" | "iconOnly"> &
  ButtonStyleProps & {
    icon: IconComponent;
    isLoading?: boolean;
    className?: string;
  };

// Server component: the icon component is a function and cannot be passed to
// the client Button, so it is rendered here and only the SVG is passed on.
// For the same reason className is a string only, not a Base UI state function.
// Icon-only buttons need an aria-label and should get a data-tooltip.
export function IconButton({ icon, isLoading, disabled, className, ...props }: IconButtonProps) {
  return (
    <Button iconOnly className={className} disabled={disabled || isLoading} {...props}>
      <ButtonContent icon={icon} isLoading={isLoading} />
    </Button>
  );
}
