import { PlusIcon } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox/Checkbox";
import { formatDayLabel } from "@/lib/date";
import { getTotals, type Ticket, type TimesheetEntry, type TimesheetField } from "./entries";
import { TimesheetRow } from "./TimesheetRow";
import styles from "./TimeSheet.module.css";

export type TimesheetTableProps = {
  // Date of the page, for the status and the label.
  date: string;
  // The shown entries; a filter hides the total and "Add rows".
  entries: TimesheetEntry[];
  isFiltered: boolean;
  selectedIds: ReadonlySet<string>;
  flashIds: ReadonlySet<string>;
  // The rows a run works on, with "Reviewing" or "Transferring".
  runningIds: ReadonlySet<string>;
  runningLabel: string;
  onSelectionChange: (selectedIds: Set<string>) => void;
  onChange: (entryId: string, field: TimesheetField, value: string) => void;
  onBlur: (entryId: string, field: TimesheetField) => void;
  onTicketSave: (entryId: string, ticket: Ticket | null) => void;
  onDelete: (entryId: string) => void;
  // Opens the detail dialog of a row.
  onOpen: (entryId: string) => void;
  onAddRows: () => void;
  isBusy: boolean;
};

// The time sheet grid: rows as cards in the grey panel, the total and "Add rows" below.
export function TimesheetTable({
  date,
  entries,
  isFiltered,
  selectedIds,
  flashIds,
  runningIds,
  runningLabel,
  onSelectionChange,
  onChange,
  onBlur,
  onTicketSave,
  onDelete,
  onOpen,
  onAddRows,
  isBusy,
}: TimesheetTableProps) {
  const selectedCount = entries.filter((entry) => selectedIds.has(entry.id)).length;
  const totals = getTotals(entries);

  // "Select all" takes the shown rows; a selection in another tab stays.
  function handleSelectedChange(entryIds: string[], isSelected: boolean) {
    const nextIds = new Set(selectedIds);

    entryIds.forEach((entryId) => (isSelected ? nextIds.add(entryId) : nextIds.delete(entryId)));
    onSelectionChange(nextIds);
  }

  // Enter and the arrow keys move a time field to the same field of the next or previous row;
  // in the booking text Enter stays a line break.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const field = (event.target as HTMLElement).dataset.field;
    const step = event.key === "Enter" || event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;

    if ((field !== "startTime" && field !== "endTime") || step === 0 || event.shiftKey || event.altKey) {
      return;
    }

    const fields = [...event.currentTarget.querySelectorAll<HTMLElement>(`[data-field="${field}"]`)];

    event.preventDefault();
    fields[fields.indexOf(event.target as HTMLElement) + step]?.focus();
  }

  return (
    <>
      <div
        className={styles["time-sheet"]}
        role="table"
        aria-label={`Bookings of ${formatDayLabel(date)}`}
        onKeyDown={handleKeyDown}
      >
        <div className={styles["time-sheet__head"]} role="row">
          <span className={styles["time-sheet__cell--select"]} role="columnheader">
            <Checkbox
              checked={entries.length > 0 && selectedCount === entries.length}
              indeterminate={selectedCount > 0 && selectedCount < entries.length}
              onCheckedChange={(isChecked) => handleSelectedChange(entries.map((entry) => entry.id), isChecked)}
              aria-label="Select all rows"
            />
          </span>
          <span role="columnheader">Start</span>
          <span role="columnheader">End</span>
          <span role="columnheader">Time</span>
          <span role="columnheader">Ticket</span>
          <span role="columnheader">Booking text</span>
          <span role="columnheader">
            <span className="visually-hidden">Status</span>
          </span>
          <span role="columnheader">
            <span className="visually-hidden">Actions</span>
          </span>
        </div>
        {entries.map((entry, index) => (
          <TimesheetRow
            key={entry.id}
            entry={entry}
            rowNumber={index + 1}
            date={date}
            isSelected={selectedIds.has(entry.id)}
            isFlashing={flashIds.has(entry.id)}
            runningLabel={runningIds.has(entry.id) ? runningLabel : null}
            onSelectedChange={(isSelected) => handleSelectedChange([entry.id], isSelected)}
            onChange={(field, value) => onChange(entry.id, field, value)}
            onBlur={(field) => onBlur(entry.id, field)}
            onTicketSave={(ticket) => onTicketSave(entry.id, ticket)}
            onDelete={() => onDelete(entry.id)}
            onOpen={() => onOpen(entry.id)}
          />
        ))}
        {!isFiltered && (
          <div className={styles["time-sheet__total"]} role="row">
            <span role="cell" />
            <span role="cell">{totals.startTime}</span>
            <span role="cell">{totals.endTime}</span>
            <span role="cell">
              <strong>{totals.duration}</strong>
            </span>
            <span className={styles["time-sheet__total-label"]} role="cell">
              Total, breaks not counted
            </span>
          </div>
        )}
      </div>
      {!isFiltered && (
        <div className={styles["time-sheet__footer"]}>
          <Button variant="ghost" size="small" icon={PlusIcon} disabled={isBusy} onClick={onAddRows}>
            Add rows
          </Button>
        </div>
      )}
    </>
  );
}
