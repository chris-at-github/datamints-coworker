"use client";

import { FolderIcon, LifeBuoyIcon, PinIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { BackButton } from "@/components/BackLink/BackLink";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Field } from "@/components/Field";
import { Loading } from "@/components/Loading/Loading";
import { NavigationButton, NavigationGroup } from "@/components/Navigation/Navigation";
import { Option, OptionList } from "@/components/OptionList/OptionList";
import { PickerGroupLabel, PickerHeading, PickerHint, PickerToolbar } from "@/components/Picker/Picker";
import { Segmented } from "@/components/Segmented/Segmented";
import { Ticket } from "@/components/Ticket/Ticket";
import type { TicketType } from "@/modules/Timesheet/entries";
import { ticketSource, type TicketSource } from "./api";
import { OPTION_ATTRIBUTE, PickerBody, PickerPopup, useStartFocus } from "./PickerPopup";
import { filterRows, TicketOptions } from "./TicketListPanel";
import type { TicketGroupRow, TicketGroupSearch, TicketRow } from "./tickets";
import { useLoad } from "./useLoad";

const MIN_QUERY_LENGTH = 2;
const SEARCH_DELAY = 250;

const WORDING: Record<TicketType, { heading: string; placeholder: string; empty: string; back: string }> = {
  helpdesk: { heading: "Choose a team", placeholder: "Search team", empty: "No team found.", back: "All teams" },
  project: { heading: "Choose a project", placeholder: "Search project or customer", empty: "No project found.", back: "All projects" },
};

export type GroupPanelProps = {
  type: TicketType;
  source: TicketSource;
  renderOption: (row: TicketRow) => ReactNode;
};

// Two steps: pick a team or project, then one of its open tickets.
export function GroupPanel({ type, source, renderOption }: GroupPanelProps) {
  const [group, setGroup] = useState<TicketGroupRow | null>(null);

  return group ? (
    <GroupTickets type={type} group={group} source={source} onBack={() => setGroup(null)} renderOption={renderOption} />
  ) : (
    <GroupChoice type={type} source={source} onChoose={setGroup} />
  );
}

export type GroupChoiceProps = {
  type: TicketType;
  source: TicketSource;
  onChoose: (group: TicketGroupRow) => void;
};

// Without a query only the pinned and recently used groups; from two characters a search in Odoo.
export function GroupChoice({ type, source, onChoose }: GroupChoiceProps) {
  const wording = WORDING[type];
  const inputRef = useStartFocus<HTMLInputElement>();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ query: string; result: TicketGroupSearch | null; error: string } | null>(null);
  const lists = useLoad(type, () => source.getGroupLists(type));
  const trimmed = query.trim();
  const isSearching = trimmed.length >= MIN_QUERY_LENGTH;

  // Debounced; a newer query aborts the older request, so outdated answers are dropped.
  useEffect(() => {
    if (!isSearching) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      source.searchGroups(type, trimmed, controller.signal).then(
        (result) => setSearch({ query: trimmed, result, error: "" }),
        (error: unknown) =>
          !controller.signal.aborted &&
          setSearch({ query: trimmed, result: null, error: error instanceof Error ? error.message : "Search failed" }),
      );
    }, SEARCH_DELAY);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isSearching, source, trimmed, type]);

  async function togglePin(group: TicketGroupRow) {
    try {
      await source.setGroupPinned(group, !group.pinned);
      lists.reload();
      setSearch((current) =>
        current?.result
          ? {
              ...current,
              result: {
                ...current.result,
                groups: current.result.groups.map((item) =>
                  item.odooId === group.odooId ? { ...item, pinned: !group.pinned } : item,
                ),
              },
            }
          : current,
      );
    } catch (error) {
      console.error(error);
    }
  }

  function renderList(groups: TicketGroupRow[], emptyText: string) {
    return groups.length === 0 ? (
      <EmptyState>{emptyText}</EmptyState>
    ) : (
      <OptionList>
        {groups.map((group) => (
          <GroupOption key={`${group.type}-${group.odooId}`} group={group} onChoose={onChoose} onTogglePin={togglePin} />
        ))}
      </OptionList>
    );
  }

  const currentSearch = isSearching && search?.query === trimmed ? search : null;
  let results;

  if (isSearching) {
    const total = currentSearch?.result?.total ?? 0;
    const shown = currentSearch?.result?.groups.length ?? 0;

    results = !currentSearch ? (
      <Loading>Searching in Odoo …</Loading>
    ) : currentSearch.error ? (
      <Alert variant="error">{currentSearch.error}</Alert>
    ) : (
      <div>
        <PickerGroupLabel>Results</PickerGroupLabel>
        {renderList(currentSearch.result?.groups ?? [], wording.empty)}
        {total > shown && (
          <PickerHint>
            {total} matches, the first {shown} are shown. Refine the search.
          </PickerHint>
        )}
      </div>
    );
  } else if (lists.error) {
    results = <Alert variant="error">{lists.error}</Alert>;
  } else if (!lists.data) {
    results = <Loading>Loading …</Loading>;
  } else {
    results = (
      <div>
        {lists.data.pinned.length > 0 && (
          <>
            <PickerGroupLabel>Pinned</PickerGroupLabel>
            {renderList(lists.data.pinned, "")}
          </>
        )}
        <PickerGroupLabel>Recently used</PickerGroupLabel>
        {renderList(lists.data.recent, "Nothing used recently.")}
      </div>
    );
  }

  return (
    <>
      <PickerHeading>{wording.heading}</PickerHeading>
      <Field.Control
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        placeholder={wording.placeholder}
        aria-label={wording.placeholder}
        data-autofocus
      />
      {results}
    </>
  );
}

type GroupOptionProps = {
  group: TicketGroupRow;
  onChoose: (group: TicketGroupRow) => void;
  onTogglePin: (group: TicketGroupRow) => void;
};

// Name and customer below it, a pin instead of the star.
function GroupOption({ group, onChoose, onTogglePin }: GroupOptionProps) {
  return (
    <Option
      {...{ [OPTION_ATTRIBUTE]: "" }}
      onClick={() => onChoose(group)}
      actions={
        <Button.Icon
          icon={PinIcon}
          isIconFilled={group.pinned}
          variant="ghost"
          size="small"
          aria-pressed={group.pinned}
          aria-label={`Pin ${group.name}`}
          data-tooltip={group.pinned ? "Unpin" : "Pin"}
          data-tooltip-align="end"
          onClick={() => onTogglePin(group)}
        />
      }
    >
      <Ticket size="small" isInline title={group.name} titleLang="de" project={group.customer || undefined} />
    </Option>
  );
}

type Scope = "mine" | "all";

const SCOPE_OPTIONS: { value: Scope; label: string }[] = [
  { value: "mine", label: "Assigned to me" },
  { value: "all", label: "All open" },
];

type GroupTicketsProps = {
  type: TicketType;
  group: TicketGroupRow;
  source: TicketSource;
  onBack: () => void;
  renderOption: (row: TicketRow) => ReactNode;
};

// Open tickets of the group with a local filter; the scope changes the Odoo query.
function GroupTickets({ type, group, source, onBack, renderOption }: GroupTicketsProps) {
  const inputRef = useStartFocus<HTMLInputElement>();
  const [scope, setScope] = useState<Scope>("mine");
  const [filter, setFilter] = useState("");
  const tickets = useLoad(`${group.odooId}-${scope}`, () => source.openGroup(group, scope === "mine"));
  const rows = tickets.data && filterRows(tickets.data.rows, filter);

  return (
    <>
      <BackButton onClick={onBack}>{WORDING[type].back}</BackButton>
      {/* The name from Odoo once loaded, as it may have changed. */}
      <PickerHeading lang="de">{tickets.data?.group.name ?? group.name}</PickerHeading>
      <PickerToolbar>
        <Field.Control
          ref={inputRef}
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.currentTarget.value)}
          placeholder="Filter by number or title"
          aria-label="Filter tickets"
          data-autofocus
        />
        <Segmented size="small" aria-label="Which tickets" options={SCOPE_OPTIONS} value={scope} onValueChange={setScope} />
      </PickerToolbar>
      <TicketOptions
        rows={rows}
        error={tickets.error}
        emptyText={
          scope === "mine" && !filter.trim() ? "Nothing assigned to you here. Switch to “All open”." : "No open ticket matches."
        }
        renderOption={renderOption}
      />
    </>
  );
}

export const GROUP_NAVIGATION: Record<TicketType, { label: string; icon: typeof FolderIcon }> = {
  helpdesk: { label: "Helpdesk", icon: LifeBuoyIcon },
  project: { label: "Projects", icon: FolderIcon },
};

const GROUP_LABELS: Record<TicketType, string> = { helpdesk: "Helpdesk team", project: "Project" };

// Helpdesk first, like in the navigation of the ticket mode.
export const GROUP_TYPES: TicketType[] = ["helpdesk", "project"];

export type GroupPickerPopupProps = {
  // The type shown first, e.g. of the chosen group.
  initialType?: TicketType;
  onChoose: (group: TicketGroupRow) => void;
  source?: TicketSource;
};

// The team or project of a new ticket: only the group lists; choosing one closes the dialog.
export function GroupPickerPopup(props: GroupPickerPopupProps) {
  return (
    <PickerPopup>
      <GroupPicker {...props} />
    </PickerPopup>
  );
}

// Mounted on every opening, so it starts with the initial type.
function GroupPicker({ initialType = "helpdesk", onChoose, source = ticketSource }: GroupPickerPopupProps) {
  const [type, setType] = useState<TicketType>(initialType);

  return (
    <PickerBody
      title="Team or project of the new ticket"
      navigation={
        <NavigationGroup label="Create in" variant="picker">
          {GROUP_TYPES.map((ticketType) => (
            <NavigationButton
              key={ticketType}
              icon={GROUP_NAVIGATION[ticketType].icon}
              label={GROUP_LABELS[ticketType]}
              isCurrent={type === ticketType}
              onClick={() => setType(ticketType)}
            />
          ))}
        </NavigationGroup>
      }
    >
      <GroupChoice key={type} type={type} source={source} onChoose={onChoose} />
    </PickerBody>
  );
}
