import { type MouseEvent, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Checkbox } from "@/components/Checkbox/Checkbox";
import { mergeClassName } from "@/lib/class-names";
import { isInvalidTime, maskTime } from "@/lib/time";
import {
  getBookingTextField,
  getEntryStatus,
  isEntryEmpty,
  type Ticket,
  type TimesheetEntry,
  type TimesheetField,
} from "./entries";
import { EntryStatus, EntryStatusRunning } from "./EntryStatus";
import { TicketCell } from "./TicketCell";
import { TimesheetRowActions } from "./TimesheetRowActions";
import styles from "./TimeSheet.module.css";

export type TimesheetRowProps = {
  entry: TimesheetEntry;
  rowNumber: number;
  // Date of the page, for the status.
  date: string;
  isSelected: boolean;
  // Lights up briefly after a review or transfer.
  isFlashing: boolean;
  // "Reviewing" or "Transferring" while a run works on the row.
  runningLabel: string | null;
  onSelectedChange: (isSelected: boolean) => void;
  onChange: (field: TimesheetField, value: string) => void;
  // Called when a field is left; the page rounds time fields and saves the entry.
  onBlur: (field: TimesheetField) => void;
  // Saves right away, like a blur.
  onTicketSave: (ticket: Ticket | null) => void;
  onDelete: () => void;
  // Opens the detail dialog.
  onOpen: () => void;
};

// A click on the free space of a cell focuses its field, like in a spreadsheet.
function focusCellField(event: MouseEvent<HTMLElement>) {
  if (event.target === event.currentTarget) {
    event.currentTarget.querySelector<HTMLElement>("[data-field]")?.focus();
  }
}

const cell = (name: string) => mergeClassName(styles["time-sheet__cell"], styles[`time-sheet__cell--${name}`]);

export function TimesheetRow({
  entry,
  rowNumber,
  date,
  isSelected,
  isFlashing,
  runningLabel,
  onSelectedChange,
  onChange,
  onBlur,
  onTicketSave,
  onDelete,
  onOpen,
}: TimesheetRowProps) {
  // Locked on focus, so clearing a reviewed text does not switch to the original while typing.
  const [editedBookingTextField, setEditedBookingTextField] = useState<TimesheetField | null>(null);
  const bookingTextField = editedBookingTextField ?? getBookingTextField(entry);
  const isEmpty = isEntryEmpty(entry);
  const isReviewed = bookingTextField === "bookingTextReviewed";

  function timeInput(field: "startTime" | "endTime", label: string) {
    return (
      <input
        className={styles["time-sheet__input"]}
        type="text"
        inputMode="numeric"
        maxLength={5}
        autoComplete="off"
        placeholder="HH:MM"
        value={entry[field]}
        data-field={field}
        aria-invalid={isInvalidTime(entry[field]) || undefined}
        // The mask keeps time fields in "HH:MM" while typing.
        onChange={(event) => onChange(field, maskTime(event.target.value))}
        onBlur={() => onBlur(field)}
        aria-label={`${label}, row ${rowNumber}`}
      />
    );
  }

  return (
    <div
      className={mergeClassName(
        styles["time-sheet__row"],
        isSelected ? styles["time-sheet__row--selected"] : undefined,
        isFlashing ? styles["time-sheet__row--flash"] : undefined,
      )}
      role="row"
    >
      <span className={cell("select")} role="cell">
        <Checkbox checked={isSelected} onCheckedChange={onSelectedChange} aria-label={`Select row ${rowNumber}`} />
      </span>
      <span className={cell("start")} role="cell" onClick={focusCellField}>
        {timeInput("startTime", "Start time")}
      </span>
      <span className={cell("end")} role="cell" onClick={focusCellField}>
        {timeInput("endTime", "End time")}
      </span>
      {/* Computed from start and end time. */}
      <span className={cell("duration")} role="cell" aria-label={`Duration, row ${rowNumber}`}>
        {entry.duration}
      </span>
      <span className={cell("ticket")} role="cell" onClick={focusCellField}>
        <TicketCell ticket={entry.ticket} onSave={onTicketSave} rowNumber={rowNumber} />
      </span>
      <span className={cell("text")} role="cell" onClick={focusCellField}>
        <textarea
          className={styles["time-sheet__input"]}
          rows={1}
          lang="de"
          data-field="bookingText"
          value={entry[bookingTextField]}
          onFocus={() => setEditedBookingTextField(getBookingTextField(entry))}
          onChange={(event) => onChange(bookingTextField, event.target.value)}
          onBlur={() => {
            onBlur(bookingTextField);
            setEditedBookingTextField(null);
          }}
          aria-label={`Booking text, row ${rowNumber}${isReviewed ? ", reviewed by AI" : ""}`}
        />
      </span>
      <span className={cell("status")} role="cell">
        {runningLabel ? (
          <EntryStatusRunning label={runningLabel} />
        ) : (
          !isEmpty && <EntryStatus status={getEntryStatus(entry, date)} error={entry.transferError} rowNumber={rowNumber} />
        )}
      </span>
      <span className={cell("actions")} role="cell">
        <TimesheetRowActions
          rowNumber={rowNumber}
          isEmpty={isEmpty}
          internalBookingText={entry.bookingTextInternal}
          onInternalBookingTextChange={(value) => onChange("bookingTextInternal", value)}
          onInternalBookingTextClose={() => onBlur("bookingTextInternal")}
          onDelete={onDelete}
          onOpen={onOpen}
        />
      </span>
      {entry.transferError && (
        <Alert variant="error" className={styles["time-sheet__alert"]}>
          Transfer failed: {entry.transferError}
        </Alert>
      )}
    </div>
  );
}
