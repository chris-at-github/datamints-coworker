import { AppWindowMacPlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { mergeClassName } from "@/lib/class-names";
import { TimesheetInternalNote } from "./TimesheetInternalNote";
import styles from "./TimeSheet.module.css";

// How long "Delete?" waits for the second click.
const CONFIRM_MS = 3000;

export type TimesheetRowActionsProps = {
  rowNumber: number;
  // Empty rows are deleted right away and have no note or details.
  isEmpty: boolean;
  internalBookingText: string;
  onInternalBookingTextChange: (value: string) => void;
  onInternalBookingTextClose: () => void;
  onDelete: () => void;
  onOpen: () => void;
};

// Note, details and delete; ghost buttons that show on hover or focus of the row.
// A row with data asks inline: the first click turns the button into "Delete?".
export function TimesheetRowActions({
  rowNumber,
  isEmpty,
  internalBookingText,
  onInternalBookingTextChange,
  onInternalBookingTextClose,
  onDelete,
  onOpen,
}: TimesheetRowActionsProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const hadFocusRef = useRef(false);

  // The buttons swap, so the focus moves along.
  useEffect(() => {
    if (isConfirming) {
      confirmRef.current?.focus();

      const timer = setTimeout(() => {
        hadFocusRef.current = document.activeElement === confirmRef.current;
        setIsConfirming(false);
      }, CONFIRM_MS);

      return () => clearTimeout(timer);
    }

    if (hadFocusRef.current) {
      hadFocusRef.current = false;
      deleteRef.current?.focus();
    }
  }, [isConfirming]);

  if (isConfirming) {
    return (
      <Button
        ref={confirmRef}
        variant="danger"
        size="small"
        icon={Trash2Icon}
        aria-label={`Confirm: delete row ${rowNumber}`}
        className={mergeClassName(styles["time-sheet__action"], styles["time-sheet__action--keep"])}
        onClick={onDelete}
      >
        Delete?
      </Button>
    );
  }

  const deleteButton = (
    <Button.Icon
      ref={deleteRef}
      icon={Trash2Icon}
      variant="ghost"
      size="small"
      aria-label={`Delete row ${rowNumber}`}
      data-tooltip="Delete row"
      data-tooltip-align="end"
      className={styles["time-sheet__action"]}
      onClick={isEmpty ? onDelete : () => setIsConfirming(true)}
    />
  );

  if (isEmpty) {
    return deleteButton;
  }

  return (
    <>
      <TimesheetInternalNote
        rowNumber={rowNumber}
        value={internalBookingText}
        onChange={onInternalBookingTextChange}
        onClose={onInternalBookingTextClose}
      />
      <Button.Icon
        icon={AppWindowMacPlusIcon}
        variant="ghost"
        size="small"
        aria-label={`Details of row ${rowNumber}`}
        data-tooltip="Details"
        data-tooltip-align="end"
        className={styles["time-sheet__action"]}
        onClick={onOpen}
      />
      {deleteButton}
    </>
  );
}
