"use client";

import { type ReactNode, useEffect, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Field } from "@/components/Field";
import { Loading } from "@/components/Loading/Loading";
import { OptionList } from "@/components/OptionList/OptionList";
import { PickerHeading } from "@/components/Picker/Picker";
import { Segmented } from "@/components/Segmented/Segmented";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import type { TicketType } from "@/modules/Timesheet/entries";
import type { TicketSource } from "./api";
import { useStartFocus } from "./PickerPopup";
import type { TicketLookup, TicketRow } from "./tickets";

const LOOKUP_DELAY = 300;

// Project first and preselected.
const TYPE_OPTIONS: { value: TicketType; label: string }[] = [
  { value: "project", label: "Project task" },
  { value: "helpdesk", label: "Helpdesk ticket" },
];

export type NumberPanelProps = {
  source: TicketSource;
  renderOption: (row: TicketRow) => ReactNode;
};

type Preview = { type: TicketType; number: string; lookup: TicketLookup | null; error: string };

// Type and number with a live lookup; only a found ticket can be taken over, by a click on its
// option or Enter in the number input.
export function NumberPanel({ source, renderOption }: NumberPanelProps) {
  const inputRef = useStartFocus<HTMLInputElement>();
  const [type, setType] = useState<TicketType>("project");
  const [number, setNumber] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);

  // Debounced; a newer input aborts the older request, so outdated answers are dropped.
  useEffect(() => {
    if (number === "") {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      source.lookup(type, number, controller.signal).then(
        (lookup) => setPreview({ type, number, lookup, error: "" }),
        (error: unknown) =>
          !controller.signal.aborted &&
          setPreview({ type, number, lookup: null, error: error instanceof Error ? error.message : "Lookup failed" }),
      );
    }, LOOKUP_DELAY);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [number, source, type]);

  const current = number !== "" && preview?.type === type && preview.number === number ? preview : null;
  const found = current?.lookup?.ticket ?? null;
  const other = current?.lookup?.other ?? null;
  const typeLabel = TYPE_OPTIONS.find((option) => option.value === type)?.label.toLowerCase();

  function switchType(next: TicketType) {
    setType(next);
    inputRef.current?.focus();
  }

  return (
    <>
      <PickerHeading>Enter a number</PickerHeading>
      <Field.Set legend="Type">
        <Segmented aria-label="Type" options={TYPE_OPTIONS} value={type} onValueChange={setType} />
      </Field.Set>
      <Field isNarrow>
        <Field.Label>Number</Field.Label>
        {/* Digits only: helpdesk and task numbers are whole numbers. */}
        <Field.Control
          ref={inputRef}
          inputMode="numeric"
          autoComplete="off"
          value={number}
          onChange={(event) => setNumber(event.currentTarget.value.replace(/\D/g, ""))}
          data-autofocus
        />
      </Field>
      {/* Announced by screen readers when the lookup finishes. */}
      <div aria-live="polite">
        {number !== "" && !current && <Loading>Searching in Odoo …</Loading>}
        {current?.error && <Alert variant="error">{current.error}</Alert>}
        {found && <OptionList>{renderOption(found)}</OptionList>}
        {current?.lookup && !found && (
          <EmptyState>
            No {typeLabel} {number} found.
            {other && (
              <>
                {" "}
                There is {ticketTypeAbbreviation(other.type)} {other.number} „<span lang="de">{other.title}</span>“.{" "}
                <Button size="small" onClick={() => switchType(other.type)}>
                  Switch
                </Button>
              </>
            )}
          </EmptyState>
        )}
      </div>
    </>
  );
}
