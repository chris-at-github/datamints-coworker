import {
  Dialog as ClientDialog,
  DialogClose,
  DialogPopup,
  type DialogProps,
  DialogSubtitle,
  DialogTitle,
  DialogTrigger,
} from "./Dialog";
import {
  DialogAside,
  DialogBody,
  DialogError,
  DialogFooter,
  DialogFooterStart,
  DialogForm,
  DialogMain,
  DialogToolbar,
  DialogWide,
} from "./DialogLayout";
import { DialogHeader } from "./DialogHeader";

export type {
  DialogCloseProps,
  DialogPopupProps,
  DialogProps,
  DialogSubtitleProps,
  DialogTitleProps,
  DialogTriggerProps,
} from "./Dialog";
export type { DialogBodyProps, DialogFooterProps } from "./DialogLayout";

// No "use client": server components cannot access properties of a client
// reference, so the parts are attached to a server-safe wrapper instead.
function DialogRoot(props: DialogProps) {
  return <ClientDialog {...props} />;
}

export const Dialog = Object.assign(DialogRoot, {
  Trigger: DialogTrigger,
  Popup: DialogPopup,
  Form: DialogForm,
  Header: DialogHeader,
  Title: DialogTitle,
  Subtitle: DialogSubtitle,
  Close: DialogClose,
  Body: DialogBody,
  Main: DialogMain,
  Aside: DialogAside,
  Wide: DialogWide,
  Toolbar: DialogToolbar,
  Error: DialogError,
  Footer: DialogFooter,
  FooterStart: DialogFooterStart,
});
