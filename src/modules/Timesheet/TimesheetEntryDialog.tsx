"use client";

import { ChevronLeftIcon, ChevronRightIcon, SparklesIcon, UnlinkIcon, UploadIcon } from "lucide-react";
import { type RefObject, useId, useRef, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { AlertDialog } from "@/components/AlertDialog";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Field, fieldLabelButtonClassName } from "@/components/Field";
import { Status, type StatusState } from "@/components/Status/Status";
import { type ShowToastOptions, useToast } from "@/components/Toast/Toast";
import { formatDayLabel } from "@/lib/date";
import { isInvalidTime, maskTime, parseTime } from "@/lib/time";
import { TicketChoice } from "@/modules/TicketForge/RequirementTargetSelect";
import { reviewEntry, transferEntries, unlinkTransfer } from "./api";
import { getAttendanceToasts } from "./attendance";
import {
  applyTransferFields,
  getBookingTextField,
  getTransferGaps,
  getTransferStatus,
  type Ticket,
  type TimesheetEntry,
  type TimesheetField,
  type TransferStatus,
} from "./entries";

const ODOO_STATUSES: Record<TransferStatus, { state: StatusState; label: string }> = {
  none: { state: "revoked", label: "Not in Odoo yet" },
  transferred: { state: "active", label: "Transferred" },
  changed: { state: "revoked", label: "Changed since the transfer" },
  error: { state: "pending", label: "Transfer failed" },
};

// The size block of the review prompt, by the duration of the entry.
function getReviewHint(duration: string): string {
  const minutes = parseTime(duration);

  if (!minutes) {
    return "Depends on the duration";
  }

  if (minutes <= 30) {
    return "Up to 30 min: only spelling and grammar";
  }

  return minutes <= 120 ? "Up to 2 h: written for the customer" : "Over 2 h: more detail, nothing invented";
}

export type TimesheetEntryDialogProps = {
  // The open entry; null closes the dialog.
  entry: TimesheetEntry | null;
  // Date of the page as "YYYY-MM-DD".
  date: string;
  // Position among the filled entries, counted from 1.
  position: number;
  count: number;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onClose: () => void;
  onChange: (field: TimesheetField, value: string) => void;
  // Called when a field is left; the page rounds time fields and saves the entry.
  onBlur: (field: TimesheetField) => void;
  onTicketSave: (ticket: Ticket | null) => void;
  // Takes over the answer of a review, transfer or unlink.
  onUpdate: (update: (entry: TimesheetEntry) => TimesheetEntry) => void;
  waitForSaves: () => Promise<void>;
};

// The detail of an entry over the grid; it edits the same state as the row.
export function TimesheetEntryDialog({ entry, onClose, ...props }: TimesheetEntryDialogProps) {
  // The ref is typed by Field.Control, the element is the booking text.
  const bookingTextRef = useRef<HTMLInputElement>(null);

  return (
    <Dialog open={entry !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Popup initialFocus={bookingTextRef}>
        {/* Keyed, so the busy state and messages start fresh for every entry. */}
        {entry && <EntryDetail key={entry.id} entry={entry} bookingTextRef={bookingTextRef} {...props} />}
      </Dialog.Popup>
    </Dialog>
  );
}

type EntryDetailProps = Omit<TimesheetEntryDialogProps, "entry" | "onClose"> & {
  entry: TimesheetEntry;
  bookingTextRef: RefObject<HTMLInputElement | null>;
};

function EntryDetail({
  entry,
  date,
  position,
  count,
  onPrevious,
  onNext,
  onChange,
  onBlur,
  onTicketSave,
  onUpdate,
  waitForSaves,
  bookingTextRef,
}: EntryDetailProps) {
  const [run, setRun] = useState<"review" | "transfer" | null>(null);
  const { showToast } = useToast();
  const ticketLabelId = useId();
  const transferStatus = getTransferStatus(entry, date);
  const odooStatus = ODOO_STATUSES[transferStatus];
  const gaps = getTransferGaps(entry);
  const hasText = entry[getBookingTextField(entry)].trim() !== "";
  const isLinked = entry.odooTimesheetId !== null;

  // The server reads the entry from the database, so pending saves go first.
  // A failed request shows as a toast; a failed transfer stays at the entry.
  async function runAction(kind: "review" | "transfer" | null, action: () => Promise<void>, failure: ShowToastOptions) {
    setRun(kind);

    try {
      await waitForSaves();
      await action();
    } catch (actionError) {
      console.error(actionError);
      showToast({ ...failure, type: "error" });
    } finally {
      setRun(null);
    }
  }

  // Only the review fields are taken over, so edits made meanwhile stay.
  function handleReview() {
    void runAction(
      "review",
      async () => {
        const { bookingTextReviewed, reviewedValues } = await reviewEntry(entry.id);

        onUpdate((current) => ({ ...current, bookingTextReviewed, reviewedValues }));
      },
      { title: "Review failed", description: "Claude did not respond. Try again in a moment." },
    );
  }

  function handleTransfer() {
    void runAction(
      "transfer",
      async () => {
        const {
          results: [result],
          attendances,
        } = await transferEntries([entry.id]);

        onUpdate((current) => applyTransferFields(current, result.entry));

        if (result.outcome === "transferred") {
          showToast({ title: "Transferred to Odoo" });
        } else if (result.outcome === "skipped") {
          showToast({ title: "Not transferred", description: result.message, type: "error" });
        }

        getAttendanceToasts(attendances).forEach((toast) => showToast(toast));
      },
      { title: "Transfer failed", description: "Odoo did not respond. Try again in a moment." },
    );
  }

  function handleUnlink() {
    void runAction(
      null,
      async () => {
        const unlinked = await unlinkTransfer(entry.id);

        onUpdate((current) => applyTransferFields(current, unlinked));
        showToast({ title: "Odoo line unlinked" });
      },
      { title: "Unlinking failed" },
    );
  }

  function timeField(field: "startTime" | "endTime", label: string) {
    return (
      <Field>
        <Field.Label>{label}</Field.Label>
        <Field.Control
          placeholder="HH:MM"
          inputMode="numeric"
          maxLength={5}
          autoComplete="off"
          value={entry[field]}
          aria-invalid={isInvalidTime(entry[field]) || undefined}
          // The mask keeps time fields in "HH:MM" while typing.
          onChange={(event) => onChange(field, maskTime(event.currentTarget.value))}
          onBlur={() => onBlur(field)}
        />
      </Field>
    );
  }

  return (
    <>
      <Dialog.Header>
        <Dialog.Title>
          Entry {position} of {count}
        </Dialog.Title>
        <Dialog.Subtitle>
          {formatDayLabel(date)}
          {entry.startTime && ` · ${entry.startTime} – ${entry.endTime || "…"}`}
        </Dialog.Subtitle>
        <Dialog.Close />
      </Dialog.Header>
      <Dialog.Body>
        <Dialog.Main>
          <Field>
            <Field.Label>Booking text</Field.Label>
            <Field.Textarea
              ref={bookingTextRef}
              isCompact
              rows={3}
              lang="de"
              value={entry.bookingText}
              onChange={(event) => onChange("bookingText", event.currentTarget.value)}
              onBlur={() => onBlur("bookingText")}
            />
          </Field>
          <Field>
            <Field.Header>
              <Field.Label>Reviewed booking text</Field.Label>
              <Button
                size="small"
                icon={SparklesIcon}
                isLoading={run === "review"}
                disabled={!hasText || run !== null}
                className={fieldLabelButtonClassName}
                onClick={handleReview}
              >
                {run === "review" ? "Reviewing …" : entry.bookingTextReviewed ? "Review again" : "Review"}
              </Button>
            </Field.Header>
            <Field.Hint>{getReviewHint(entry.duration)}</Field.Hint>
            <Field.Textarea
              isCompact
              rows={3}
              lang="de"
              placeholder="Claude writes the reviewed text here"
              value={entry.bookingTextReviewed}
              onChange={(event) => onChange("bookingTextReviewed", event.currentTarget.value)}
              onBlur={() => onBlur("bookingTextReviewed")}
            />
          </Field>
          <Field>
            <Field.Label>Internal booking text</Field.Label>
            <Field.Textarea
              isCompact
              rows={2}
              lang="de"
              value={entry.bookingTextInternal}
              onChange={(event) => onChange("bookingTextInternal", event.currentTarget.value)}
              onBlur={() => onBlur("bookingTextInternal")}
            />
          </Field>
        </Dialog.Main>
        <Dialog.Aside>
          <Field.Row>
            {timeField("startTime", "Start")}
            {timeField("endTime", "End")}
            {/* Computed from start and end time. */}
            <Field>
              <Field.Label nativeLabel={false} render={<span />}>
                Time
              </Field.Label>
              <Field.Value>{entry.duration || "–"}</Field.Value>
            </Field>
          </Field.Row>
          <Field>
            <Field.Label nativeLabel={false} render={<span id={ticketLabelId} />}>
              Ticket
            </Field.Label>
            <TicketChoice ticket={entry.ticket} onChoose={onTicketSave} labelId={ticketLabelId} />
          </Field>
          <Field>
            <Field.Label nativeLabel={false} render={<span />}>
              Odoo
            </Field.Label>
            <Field.Value>
              <Status state={odooStatus.state}>{odooStatus.label}</Status>
            </Field.Value>
            {gaps.length > 0 && <Field.Hint>Missing: {gaps.join(", ")}</Field.Hint>}
            {isLinked && (
              <div>
                <AlertDialog>
                  <AlertDialog.Trigger
                    render={<Button variant="ghost" size="small" icon={UnlinkIcon} />}
                    disabled={run !== null}
                  >
                    Unlink Odoo line
                  </AlertDialog.Trigger>
                  <AlertDialog.Popup>
                    <AlertDialog.Header>
                      <AlertDialog.Title>Unlink the Odoo line?</AlertDialog.Title>
                      <AlertDialog.Description>
                        The next transfer creates a new line. If the old line still exists in Odoo, the booking is
                        duplicated.
                      </AlertDialog.Description>
                      <AlertDialog.Close />
                    </AlertDialog.Header>
                    <AlertDialog.Footer>
                      <AlertDialog.Close>Cancel</AlertDialog.Close>
                      <AlertDialog.Close render={<Button variant="danger" icon={UnlinkIcon} />} onClick={handleUnlink}>
                        Unlink
                      </AlertDialog.Close>
                    </AlertDialog.Footer>
                  </AlertDialog.Popup>
                </AlertDialog>
              </div>
            )}
          </Field>
        </Dialog.Aside>
      </Dialog.Body>
      {entry.transferError && (
        <Dialog.Error>
          <Alert variant="error">Transfer failed: {entry.transferError}</Alert>
        </Dialog.Error>
      )}
      <Dialog.Footer>
        <Dialog.FooterStart>
          <Button.Icon
            icon={ChevronLeftIcon}
            aria-label="Previous entry"
            data-tooltip="Previous entry"
            disabled={!onPrevious}
            onClick={() => onPrevious?.()}
          />
          <Button.Icon
            icon={ChevronRightIcon}
            aria-label="Next entry"
            data-tooltip="Next entry"
            disabled={!onNext}
            onClick={() => onNext?.()}
          />
        </Dialog.FooterStart>
        <Button
          variant="primary"
          icon={UploadIcon}
          isLoading={run === "transfer"}
          disabled={gaps.length > 0 || run !== null}
          onClick={handleTransfer}
        >
          {run === "transfer" ? "Transferring …" : isLinked ? "Transfer again" : "Transfer to Odoo"}
        </Button>
      </Dialog.Footer>
    </>
  );
}
