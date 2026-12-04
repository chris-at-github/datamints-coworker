"use client";

import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Popover } from "@/components/Popover";
import { formatDate } from "@/lib/date";

export type TimesheetNewForDateProps = {
  onCreate: (date: string) => void;
};

// Dropdown next to "New" for the page of a chosen day. The browser's date input
// is used, so the calendar looks like the browser's; future days are not allowed.
export function TimesheetNewForDate({ onCreate }: TimesheetNewForDateProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Taken when the popover opens, so a page left open overnight allows the new day.
  const [today, setToday] = useState(() => formatDate(new Date()));
  const [date, setDate] = useState(today);
  // "YYYY-MM-DD" compares like a date; the max attribute is not enforced on typed values.
  const isValid = date !== "" && date <= today;

  function handleOpenChange(open: boolean) {
    if (open) {
      const current = formatDate(new Date());

      setToday(current);
      setDate(current);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isValid) {
      onCreate(date);
    }
  }

  return (
    <Popover onOpenChange={handleOpenChange}>
      <Popover.Trigger
        render={
          <Button.Icon
            icon={ChevronDownIcon}
            aria-label="New page for a date"
            data-tooltip="New page for a date"
            data-tooltip-align="end"
          />
        }
      />
      <Popover.Popup align="end" initialFocus={inputRef}>
        <form onSubmit={handleSubmit}>
          <Field>
            <Field.Label>Page for a date</Field.Label>
            <Field.Hint>An existing page of this date opens instead.</Field.Hint>
            <Field.Control
              ref={inputRef}
              type="date"
              max={today}
              required
              value={date}
              onChange={(event) => setDate(event.currentTarget.value)}
            />
          </Field>
          <Popover.Footer>
            <Button type="submit" size="small" variant="primary" icon={PlusIcon} disabled={!isValid}>
              Create
            </Button>
          </Popover.Footer>
        </form>
      </Popover.Popup>
    </Popover>
  );
}
