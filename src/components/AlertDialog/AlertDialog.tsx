"use client";

import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { XIcon } from "lucide-react";
import { Button } from "@/components/Button/Button";
import styles from "@/components/Dialog/Dialog.module.css";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName, mergeStateClassName } from "@/lib/class-names";

// Client component: the parts merge className functions and render the client
// Button, see Button.tsx. index.tsx assembles them as AlertDialog.Trigger etc.
// A short question in the look of a small dialog (.dialog--small); the styles live in Dialog.

export type AlertDialogProps = BaseAlertDialog.Root.Props;

export function AlertDialog(props: AlertDialogProps) {
  return <BaseAlertDialog.Root {...props} />;
}

export type AlertDialogTriggerProps = BaseAlertDialog.Trigger.Props;

// Rendered as the own Button; a render prop passed by the caller still wins.
export function AlertDialogTrigger(props: AlertDialogTriggerProps) {
  return <BaseAlertDialog.Trigger render={<Button />} {...props} />;
}

export type AlertDialogPopupProps = BaseAlertDialog.Popup.Props;

// Portal and backdrop are always needed, so they are part of the popup.
export function AlertDialogPopup({ className, ...props }: AlertDialogPopupProps) {
  return (
    <BaseAlertDialog.Portal>
      <BaseAlertDialog.Backdrop className={styles["dialog__backdrop"]} />
      <BaseAlertDialog.Popup
        className={mergeStateClassName(mergeClassName(styles.dialog, styles["dialog--small"]), className)}
        data-theme="default"
        {...props}
      />
    </BaseAlertDialog.Portal>
  );
}

export type AlertDialogTitleProps = BaseAlertDialog.Title.Props;

export function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return <BaseAlertDialog.Title className={mergeStateClassName(styles["dialog__title"], className)} {...props} />;
}

export type AlertDialogDescriptionProps = BaseAlertDialog.Description.Props;

// The subtitle below the title.
export function AlertDialogDescription({ className, ...props }: AlertDialogDescriptionProps) {
  return (
    <BaseAlertDialog.Description className={mergeStateClassName(styles["dialog__subtitle"], className)} {...props} />
  );
}

export type AlertDialogCloseProps = BaseAlertDialog.Close.Props;

// Without children: the close button at the top right (place it in AlertDialog.Header).
// With children: a Button that closes; an onClick runs before, e.g. to confirm the action.
export function AlertDialogClose({ children, ...props }: AlertDialogCloseProps) {
  if (children !== undefined) {
    return (
      <BaseAlertDialog.Close render={<Button />} {...props}>
        {children}
      </BaseAlertDialog.Close>
    );
  }

  return (
    <BaseAlertDialog.Close
      render={<Button variant="ghost" iconOnly className={styles["dialog__close"]} />}
      aria-label="Close"
      data-tooltip="Close"
      data-tooltip-position="left"
      {...props}
    >
      <Icon icon={XIcon} />
    </BaseAlertDialog.Close>
  );
}
