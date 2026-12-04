import { MessageSquareIcon, MessageSquareTextIcon } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Popover } from "@/components/Popover";
import { mergeClassName } from "@/lib/class-names";
import styles from "./TimeSheet.module.css";

export type TimesheetInternalNoteProps = {
  rowNumber: number;
  value: string;
  onChange: (value: string) => void;
  // Called when the popover closes, by "Done", Escape or a click outside.
  onClose: () => void;
};

// The rarely used internal booking text, edited in a popover; a filled note keeps its button visible.
export function TimesheetInternalNote({ rowNumber, value, onChange, onClose }: TimesheetInternalNoteProps) {
  const textareaId = useId();
  const note = value.trim();

  return (
    // Saving on close instead of on blur: a focused element that is removed with
    // the popup does not reliably fire blur.
    <Popover onOpenChange={(open) => !open && onClose()}>
      <Popover.Trigger
        render={
          <Button.Icon
            icon={note ? MessageSquareTextIcon : MessageSquareIcon}
            variant="ghost"
            size="small"
            aria-label={`Internal booking text, row ${rowNumber}: ${note || "empty"}`}
            data-tooltip={note ? `Internal: ${note}` : "Internal booking text"}
            data-tooltip-align="end"
            className={mergeClassName(styles["time-sheet__action"], note ? styles["time-sheet__action--keep"] : undefined)}
          />
        }
      />
      <Popover.Popup>
        <Field>
          <Field.Label htmlFor={textareaId}>Internal booking text</Field.Label>
          <Field.Textarea
            id={textareaId}
            isCompact
            rows={3}
            lang="de"
            value={value}
            onChange={(event) => onChange(event.currentTarget.value)}
          />
        </Field>
        <Popover.Footer>
          <Popover.Close render={<Button size="small" />}>Done</Popover.Close>
        </Popover.Footer>
      </Popover.Popup>
    </Popover>
  );
}
