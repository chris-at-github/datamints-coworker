"use client";

import { Fragment, type ReactNode, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Field } from "@/components/Field";
import { Loading } from "@/components/Loading/Loading";
import { OptionList } from "@/components/OptionList/OptionList";
import { PickerHeading } from "@/components/Picker/Picker";
import { useStartFocus } from "./PickerPopup";
import { getRowKey, type TicketRow } from "./tickets";

// Local filter by number and title, shared by the lists of the picker.
export function filterRows(rows: TicketRow[], filter: string): TicketRow[] {
  const query = filter.trim().toLowerCase();

  return rows.filter((row) => row.number.includes(query) || row.title.toLowerCase().includes(query));
}

export type TicketOptionsProps = {
  // Null while loading.
  rows: TicketRow[] | null;
  error: string;
  emptyText: ReactNode;
  renderOption: (row: TicketRow) => ReactNode;
};

// The options, or loading, error or empty state instead.
export function TicketOptions({ rows, error, emptyText, renderOption }: TicketOptionsProps) {
  if (error) {
    return <Alert variant="error">{error}</Alert>;
  }

  if (rows === null) {
    return <Loading>Loading …</Loading>;
  }

  if (rows.length === 0) {
    return <EmptyState>{emptyText}</EmptyState>;
  }

  return (
    <OptionList>
      {rows.map((row) => (
        <Fragment key={getRowKey(row)}>{renderOption(row)}</Fragment>
      ))}
    </OptionList>
  );
}

export type TicketListPanelProps = {
  title: string;
  // Null while loading.
  rows: TicketRow[] | null;
  error: string;
  emptyText: string;
  // Shown when the filter hides all rows.
  noMatchText: string;
  renderOption: (row: TicketRow) => ReactNode;
};

// A personal list with a local filter by number and title.
export function TicketListPanel({ title, rows, error, emptyText, noMatchText, renderOption }: TicketListPanelProps) {
  const inputRef = useStartFocus<HTMLInputElement>();
  const [filter, setFilter] = useState("");

  return (
    <>
      <PickerHeading>{title}</PickerHeading>
      <Field.Control
        ref={inputRef}
        type="search"
        value={filter}
        onChange={(event) => setFilter(event.currentTarget.value)}
        placeholder="Filter by number or title"
        aria-label="Filter by number or title"
        data-autofocus
      />
      <TicketOptions
        rows={rows && filterRows(rows, filter)}
        error={error}
        emptyText={filter.trim() ? noMatchText : emptyText}
        renderOption={renderOption}
      />
    </>
  );
}
