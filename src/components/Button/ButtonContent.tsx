import { LoaderCircleIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";

export type ButtonContentProps = {
  icon?: IconComponent;
  // Replaces the icon by a spinning loader while the action runs.
  isLoading?: boolean;
  // Filled shape, e.g. the star of a favorite.
  isIconFilled?: boolean;
  children?: ReactNode;
};

// Icon and text of a button: the text sits in a <span>, so the gap of the button separates them.
export function ButtonContent({ icon, isLoading, isIconFilled, children }: ButtonContentProps) {
  const shownIcon = isLoading ? LoaderCircleIcon : icon;
  if (!shownIcon) return children;

  return (
    <>
      <Icon icon={shownIcon} spin={isLoading} filled={isIconFilled && !isLoading} />
      {children !== undefined && children !== null && <span>{children}</span>}
    </>
  );
}
