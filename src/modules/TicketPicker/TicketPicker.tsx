"use client";

import { BotIcon, HistoryIcon, KeyboardIcon, StarIcon, UserCheckIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { type IconComponent } from "@/components/Icon/Icon";
import { NavigationButton, NavigationGroup } from "@/components/Navigation/Navigation";
import type { Ticket } from "@/modules/Timesheet/entries";
import { ticketSource, type TicketSource } from "./api";
import { GROUP_NAVIGATION, GroupPanel } from "./GroupPanel";
import { NumberPanel } from "./NumberPanel";
import { PickerBody, PickerPopup } from "./PickerPopup";
import { TicketListPanel } from "./TicketListPanel";
import { TicketOption } from "./TicketOption";
import { getRowKey, type TicketRow } from "./tickets";
import { useLoad } from "./useLoad";

type View = "favorites" | "recently-booked" | "coworked" | "recently-worked" | "helpdesk" | "projects" | "number";

const NAVIGATION: { group: string; entries: { view: View; label: string; icon: IconComponent }[] }[] = [
  {
    group: "Personal",
    entries: [
      { view: "favorites", label: "Favorites", icon: StarIcon },
      { view: "recently-booked", label: "Recently booked", icon: HistoryIcon },
      { view: "coworked", label: "Coworked", icon: BotIcon },
      { view: "recently-worked", label: "Recently worked", icon: UserCheckIcon },
    ],
  },
  {
    group: "Search",
    entries: [
      { view: "helpdesk", ...GROUP_NAVIGATION.helpdesk },
      { view: "projects", ...GROUP_NAVIGATION.project },
    ],
  },
  { group: "Direct", entries: [{ view: "number", label: "Enter number", icon: KeyboardIcon }] },
];

// A favorite added or removed while the picker is open.
type FavoriteChange = { row: TicketRow; isFavorite: boolean };

const VIEWS = NAVIGATION.flatMap((group) => group.entries.map((entry) => entry.view));

// The last used entry is a UI setting only, so it stays in the browser.
const VIEW_STORAGE_KEY = "ticket-picker:view";

function readStoredView(): View {
  const stored = typeof window === "undefined" ? null : window.localStorage.getItem(VIEW_STORAGE_KEY);

  return VIEWS.includes(stored as View) ? (stored as View) : "favorites";
}

export type TicketPickerPopupProps = {
  ticket: Ticket | null;
  // Null for "Remove ticket"; the caller closes the dialog.
  onSelect: (ticket: Ticket | null) => void;
  source?: TicketSource;
};

// The Ticket Picker as the popup of a Dialog: where to look on the left, the chosen list on the right.
export function TicketPickerPopup(props: TicketPickerPopupProps) {
  return (
    <PickerPopup>
      <TicketPicker {...props} />
    </PickerPopup>
  );
}

// Mounted on every opening, so it starts with the stored view and loads its data then.
function TicketPicker({ ticket, onSelect, source = ticketSource }: TicketPickerPopupProps) {
  const [view, setView] = useState<View>(readStoredView);
  const [error, setError] = useState("");
  const [isStoring, setIsStoring] = useState(false);
  // "#" switches to "Enter number" only as the first key after opening.
  const hasTypedRef = useRef(false);
  const favorites = useLoad("favorites", () => source.getFavorites());
  // Kept locally instead of reloading, so a removed favorite stays in its list
  // until the picker is opened again and the removal can be undone.
  const [favoriteChanges, setFavoriteChanges] = useState<Map<string, FavoriteChange>>(() => new Map());
  const [pendingFavorites, setPendingFavorites] = useState<Set<string>>(() => new Set());
  const loadedFavorites = new Map((favorites.data ?? []).map((row) => [getRowKey(row), row]));
  // Favorites added in other lists are appended, like the server orders them.
  const favoriteRows =
    favorites.data &&
    [...favorites.data, ...[...favoriteChanges.values()].map((change) => change.row)].filter(
      (row, index, rows) => rows.findIndex((other) => getRowKey(other) === getRowKey(row)) === index,
    );
  const currentKey = ticket ? getRowKey(ticket) : null;

  // Only a choice in the navigation is stored; "#" is a shortcut for this opening.
  function changeView(nextView: View) {
    setView(nextView);
    window.localStorage.setItem(VIEW_STORAGE_KEY, nextView);
  }

  function handleKeyDownCapture(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key.length !== 1 || hasTypedRef.current) {
      return;
    }

    hasTypedRef.current = true;

    if (event.key === "#" && view !== "number") {
      event.preventDefault();
      setView("number");
    }
  }

  // Stored tickets are taken over without Odoo; rows from Odoo are stored first.
  async function pick(row: TicketRow) {
    if (row.ticket) {
      onSelect(row.ticket);
      return;
    }

    setIsStoring(true);
    setError("");

    try {
      onSelect(await source.store(row.type, row.odooId, false));
    } catch (storeError) {
      setError(storeError instanceof Error ? storeError.message : "The ticket could not be taken over.");
    } finally {
      setIsStoring(false);
    }
  }

  function isFavorite(row: TicketRow) {
    const key = getRowKey(row);

    return favoriteChanges.get(key)?.isFavorite ?? loadedFavorites.has(key);
  }

  // Rows from Odoo have no stored ticket: adding stores it, removing uses the
  // stored ticket of the favorite.
  async function toggleFavorite(row: TicketRow) {
    const key = getRowKey(row);
    const favorite = !isFavorite(row);
    const stored = favoriteChanges.get(key)?.row.ticket ?? loadedFavorites.get(key)?.ticket ?? row.ticket;

    setPendingFavorites((current) => new Set(current).add(key));
    setError("");

    try {
      const storedTicket = stored
        ? await source.setFavorite(stored.id, favorite).then(() => stored)
        : await source.store(row.type, row.odooId, true);

      setFavoriteChanges((current) =>
        new Map(current).set(key, { row: { ...row, ticket: storedTicket }, isFavorite: favorite }),
      );
    } catch (favoriteError) {
      setError(favoriteError instanceof Error ? favoriteError.message : "The favorite could not be saved.");
    } finally {
      setPendingFavorites((current) => {
        const next = new Set(current);

        next.delete(key);
        return next;
      });
    }
  }

  function renderOption(row: TicketRow): ReactNode {
    return (
      <TicketOption
        row={row}
        onPick={(picked) => void pick(picked)}
        isCurrent={getRowKey(row) === currentKey}
        favorite={{
          isFavorite: isFavorite(row),
          isPending: pendingFavorites.has(getRowKey(row)),
          onToggle: () => void toggleFavorite(row),
        }}
      />
    );
  }

  let content;

  switch (view) {
    case "favorites":
      content = (
        <TicketListPanel
          title="Favorites"
          rows={favoriteRows}
          error={favorites.error}
          emptyText="No favorites yet. Add them with the star."
          noMatchText="No favorite matches."
          renderOption={renderOption}
        />
      );
      break;
    case "recently-booked":
      content = <RecentlyBooked source={source} renderOption={renderOption} />;
      break;
    case "coworked":
      content = <Coworked source={source} renderOption={renderOption} />;
      break;
    case "recently-worked":
      content = <RecentlyWorked source={source} renderOption={renderOption} />;
      break;
    case "helpdesk":
    case "projects":
      // Keyed, so switching between the two starts with the group choice again.
      content = (
        <GroupPanel key={view} type={view === "helpdesk" ? "helpdesk" : "project"} source={source} renderOption={renderOption} />
      );
      break;
    case "number":
      content = <NumberPanel source={source} renderOption={renderOption} />;
      break;
  }

  return (
    <PickerBody
      title="Ticket"
      error={error}
      isStoring={isStoring}
      onRemove={ticket ? () => onSelect(null) : undefined}
      onKeyDownCapture={handleKeyDownCapture}
      navigation={NAVIGATION.map(({ group, entries }) => (
        <NavigationGroup key={group} label={group} variant="picker">
          {entries.map((entry) => (
            <NavigationButton
              key={entry.view}
              icon={entry.icon}
              label={entry.label}
              isCurrent={view === entry.view}
              count={entry.view === "favorites" && favoriteRows ? favoriteRows.filter(isFavorite).length : undefined}
              onClick={() => changeView(entry.view)}
            />
          ))}
        </NavigationGroup>
      ))}
    >
      {content}
    </PickerBody>
  );
}

type ListViewProps = {
  source: TicketSource;
  renderOption: (row: TicketRow) => ReactNode;
};

function RecentlyBooked({ source, renderOption }: ListViewProps) {
  const rows = useLoad("recently-booked", () => source.getRecentlyBooked());

  return (
    <TicketListPanel
      title="Recently booked"
      rows={rows.data}
      error={rows.error}
      emptyText="Nothing booked yet."
      noMatchText="No booked ticket matches."
      renderOption={renderOption}
    />
  );
}

function Coworked({ source, renderOption }: ListViewProps) {
  const rows = useLoad("coworked", () => source.getCoworked());

  return (
    <TicketListPanel
      title="Coworked"
      rows={rows.data}
      error={rows.error}
      emptyText="Nothing coworked yet."
      noMatchText="No coworked ticket matches."
      renderOption={renderOption}
    />
  );
}

function RecentlyWorked({ source, renderOption }: ListViewProps) {
  const rows = useLoad("recently-worked", () => source.getRecentlyWorked());

  return (
    <TicketListPanel
      title="Assigned to you"
      rows={rows.data}
      error={rows.error}
      emptyText="No open ticket assigned to you."
      noMatchText="No open ticket assigned to you matches."
      renderOption={renderOption}
    />
  );
}
