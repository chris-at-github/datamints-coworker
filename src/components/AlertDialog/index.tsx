import { DialogHeader } from "@/components/Dialog/DialogHeader";
import { DialogFooter, type DialogFooterProps } from "@/components/Dialog/DialogLayout";
import {
  AlertDialog as ClientAlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./AlertDialog";

export type {
  AlertDialogCloseProps,
  AlertDialogDescriptionProps,
  AlertDialogPopupProps,
  AlertDialogProps,
  AlertDialogTitleProps,
  AlertDialogTriggerProps,
} from "./AlertDialog";

// No "use client": server components cannot access properties of a client
// reference, so the parts are attached to a server-safe wrapper instead.
function AlertDialogRoot(props: AlertDialogProps) {
  return <ClientAlertDialog {...props} />;
}

// Without a body the footer keeps the white of the dialog.
function AlertDialogFooter({ theme = "default", ...props }: DialogFooterProps) {
  return <DialogFooter theme={theme} {...props} />;
}

export const AlertDialog = Object.assign(AlertDialogRoot, {
  Trigger: AlertDialogTrigger,
  Popup: AlertDialogPopup,
  Header: DialogHeader,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Close: AlertDialogClose,
  Footer: AlertDialogFooter,
});
