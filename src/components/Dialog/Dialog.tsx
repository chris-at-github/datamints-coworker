"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName, mergeStateClassName } from "@/lib/class-names";
import styles from "./Dialog.module.css";

// Client component: the parts merge className functions and render the client
// Button, see Button.tsx. index.tsx assembles them as Dialog.Trigger etc.
// Unlike AlertDialog it can be dismissed by Escape or a click on the backdrop.

export type DialogProps = BaseDialog.Root.Props;

export function Dialog(props: DialogProps) {
  return <BaseDialog.Root {...props} />;
}

export type DialogTriggerProps = BaseDialog.Trigger.Props;

// Without styles: callers pass the own button via the render prop.
export function DialogTrigger(props: DialogTriggerProps) {
  return <BaseDialog.Trigger {...props} />;
}

export type DialogPopupProps = BaseDialog.Popup.Props & {
  // small: short question without content.
  size?: "default" | "small";
};

// Portal and backdrop are always needed, so they are part of the popup.
// The popup carries its own theme, the body and footer switch to muted.
export function DialogPopup({ size = "default", className, ...props }: DialogPopupProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className={styles["dialog__backdrop"]} />
      <BaseDialog.Popup
        className={mergeStateClassName(
          mergeClassName(styles.dialog, size === "small" ? styles["dialog--small"] : undefined),
          className,
        )}
        data-theme="default"
        {...props}
      />
    </BaseDialog.Portal>
  );
}

export type DialogTitleProps = BaseDialog.Title.Props;

export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return <BaseDialog.Title className={mergeStateClassName(styles["dialog__title"], className)} {...props} />;
}

export type DialogSubtitleProps = BaseDialog.Description.Props;

// Linked to the dialog as its description.
export function DialogSubtitle({ className, ...props }: DialogSubtitleProps) {
  return <BaseDialog.Description className={mergeStateClassName(styles["dialog__subtitle"], className)} {...props} />;
}

export type DialogCloseProps = BaseDialog.Close.Props;

// Without children: the close button at the top right (place it in Dialog.Header).
// With children: a Button that closes, kept for existing calls.
export function DialogClose({ children, ...props }: DialogCloseProps) {
  if (children !== undefined) return <BaseDialog.Close render={<Button />} {...props}>{children}</BaseDialog.Close>;

  return (
    <BaseDialog.Close
      render={<Button variant="ghost" iconOnly className={styles["dialog__close"]} />}
      aria-label="Close"
      data-tooltip="Close"
      data-tooltip-position="left"
      {...props}
    >
      <Icon icon={XIcon} />
    </BaseDialog.Close>
  );
}
