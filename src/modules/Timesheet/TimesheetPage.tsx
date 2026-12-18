"use client";

import { ArchiveIcon, ArchiveRestoreIcon, CircleCheckIcon, PlusIcon, SparklesIcon, UploadIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { ActionBar, ActionBarNote, ActionBarSpacer } from "@/components/ActionBar/ActionBar";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Indicator } from "@/components/Indicator/Indicator";
import { ListSectionPanel } from "@/components/ListSection/ListSection";
import { MetaList, MetaListItem } from "@/components/MetaList/MetaList";
import { Notice } from "@/components/Notice/Notice";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { Section } from "@/components/Section/Section";
import { Tabs } from "@/components/Tabs";
import { Tag } from "@/components/Tag/Tag";
import { type ShowToastOptions, useToast } from "@/components/Toast/Toast";
import { formatDate } from "@/lib/date";
import { checkIn, deleteEntry, restoreEntry, saveEntry, transferEntries } from "./api";
import { getAttendanceToasts, getCheckInToast } from "./attendance";
import {
  applyTransferFields,
  createEmptyEntries,
  getEntryStatus,
  getNextSorting,
  getTotals,
  isEntryEmpty,
  roundEntryTime,
  setTicket,
  type PageSummary,
  type Ticket,
  type TimesheetEntry,
  type TimesheetField,
  type TimesheetNeighbors,
  type TimesheetPageData,
  type TransferResult,
  updateEntry,
} from "./entries";
import { ArchivedPagesDialog } from "./ArchivedPagesDialog";
import { DatePager } from "./DatePager";
import { TimesheetEntryDialog } from "./TimesheetEntryDialog";
import { EntryStatusErrorIcon } from "./EntryStatus";
import { TimesheetMoreMenu } from "./TimesheetMoreMenu";
import { TimesheetNewForDate } from "./TimesheetNewForDate";
import { TimesheetTable } from "./TimesheetTable";
import { usePendingSaves } from "@/lib/use-pending-saves";
import { useReviewRun } from "./useReviewRun";
import { useRowFlash } from "./useRowFlash";

const ADDED_ROW_COUNT = 5;

const SHEET_TABS = ["all", "open", "odoo"] as const;

type SheetTab = (typeof SHEET_TABS)[number];

const EMPTY_TEXTS: Record<SheetTab, string> = {
  all: "",
  open: "All booking texts are reviewed.",
  odoo: "Everything is in Odoo.",
};

// "Not reviewed" and "Not in Odoo" show only filled rows.
function isInTab(entry: TimesheetEntry, tab: SheetTab, date: string): boolean {
  if (tab === "all") {
    return true;
  }

  if (isEntryEmpty(entry)) {
    return false;
  }

  const status = getEntryStatus(entry, date);

  return tab === "open" ? status === "open" : status !== "transferred";
}

// Title "3 transferred", description e.g. "1 skipped (No ticket), 1 failed".
function summarizeTransfer(results: TransferResult[]): ShowToastOptions {
  const count = (outcome: TransferResult["outcome"]) => results.filter((result) => result.outcome === outcome);
  const skipped = count("skipped");
  const failed = count("failed");
  const reasons = [...new Set(skipped.map((result) => result.message))].join(", ");
  const parts = [skipped.length > 0 ? `${skipped.length} skipped (${reasons})` : "", failed.length > 0 ? `${failed.length} failed` : ""];

  return {
    title: `${count("transferred").length} transferred`,
    description: parts.filter(Boolean).join(", ") || undefined,
    type: failed.length > 0 ? "error" : "success",
  };
}

export type TimesheetPageProps = {
  page: TimesheetPageData;
  neighbors: TimesheetNeighbors;
  // All non-archived pages, for the date dropdown.
  pages: PageSummary[];
  // "New" is disabled then, so there is at most one page per day.
  hasTodayPage: boolean;
  onNew: () => void;
  // Opens the page of the date, created if there is none yet.
  onNewForDate: (date: string) => void;
  onNavigate: (pageId: string) => void;
  onArchive: () => void;
  // Restores the shown page or one from the dialog "Archived pages"; rejects if it failed.
  onRestore: (page: Pick<PageSummary, "id" | "date">) => Promise<void>;
};

// One page holds the entries of exactly one day; the loaded entries are the
// starting state, changes are kept here.
export function TimesheetPage({
  page,
  neighbors,
  pages,
  hasTodayPage,
  onNew,
  onNewForDate,
  onNavigate,
  onArchive,
  onRestore,
}: TimesheetPageProps) {
  const [entries, setEntries] = useState(page.entries);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  // The rows of the running transfer, empty while none runs.
  const [transferIds, setTransferIds] = useState<ReadonlySet<string>>(new Set());
  const [tab, setTab] = useState<SheetTab>("all");
  // The entry in the detail dialog.
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const { trackSave, waitForSaves } = usePendingSaves();
  const { showToast } = useToast();
  const { flashIds, flash } = useRowFlash();
  // Set after the first check-in request, so later saves do not ask Odoo again.
  const hasCheckedInRef = useRef(false);
  // Only the review fields are taken over, so edits made during the run stay.
  const reviewRun = useReviewRun((reviewed) => {
    replaceEntry(reviewed.id, (entry) => ({
      ...entry,
      bookingTextReviewed: reviewed.bookingTextReviewed,
      reviewedValues: reviewed.reviewedValues,
    }));
    flash([reviewed.id]);
  });
  const isTransferring = transferIds.size > 0;
  const isReviewing = reviewRun.progress !== null;
  const isBusy = isTransferring || isReviewing;

  function replaceEntry(entryId: string, update: (entry: TimesheetEntry) => TimesheetEntry) {
    setEntries((currentEntries) => currentEntries.map((entry) => (entry.id === entryId ? update(entry) : entry)));
  }

  function handleChange(entryId: string, field: TimesheetField, value: string) {
    replaceEntry(entryId, (entry) => updateEntry(entry, field, value));
  }

  // Every blur saves the whole entry, also for empty rows; time fields are
  // rounded first, so the rounded value is stored.
  function handleBlur(entryId: string, field: TimesheetField) {
    const entry = entries.find((current) => current.id === entryId)!;
    const nextEntry = roundEntryTime(entry, field);

    if (nextEntry !== entry) {
      replaceEntry(entryId, () => nextEntry);
    }

    trackSave(saveEntry(page.id, nextEntry));
    checkInOnFirstEntry(nextEntry);
  }

  // The first filled entry of today's page checks in to Odoo; the server checks
  // the day and an existing attendance again. Asked once per mounted page and
  // after the pending saves, so the server sees the start time of this entry.
  function checkInOnFirstEntry(entry: TimesheetEntry) {
    if (hasCheckedInRef.current || isEntryEmpty(entry) || page.date !== formatDate(new Date())) {
      return;
    }

    hasCheckedInRef.current = true;
    waitForSaves()
      .then(() => checkIn(page.id))
      .then((result) => {
        const toast = getCheckInToast(result);

        if (toast) {
          showToast(toast);
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        showToast({ title: "Check-in failed", type: "error" });
      });
  }

  function handleTicketSave(entryId: string, ticket: Ticket | null) {
    const nextEntry = setTicket(entries.find((entry) => entry.id === entryId)!, ticket);

    replaceEntry(entryId, () => nextEntry);
    trackSave(saveEntry(page.id, nextEntry));
    checkInOnFirstEntry(nextEntry);
  }

  // Selected rows without any value are left out silently, they are no mistake.
  function getSelectedFilledEntries(): TimesheetEntry[] {
    return entries.filter((entry) => selectedIds.has(entry.id) && !isEntryEmpty(entry));
  }

  // The server reads the entries from the database, so pending saves go first.
  // Rows that were not transferred stay selected for another try.
  async function handleTransfer() {
    const ids = getSelectedFilledEntries().map((entry) => entry.id);

    // The route rejects an empty list, and there is nothing to send.
    if (ids.length === 0) {
      setSelectedIds(new Set());
      showToast(summarizeTransfer([]));
      return;
    }

    setTransferIds(new Set(ids));

    try {
      await waitForSaves();
      const { results, attendances } = await transferEntries(ids);
      const resultsById = new Map(results.map((result) => [result.id, result]));

      setEntries((currentEntries) =>
        currentEntries.map((entry) => applyTransferFields(entry, resultsById.get(entry.id)?.entry ?? null)),
      );
      setSelectedIds(new Set(results.filter((result) => result.outcome !== "transferred").map((result) => result.id)));
      flash(results.filter((result) => result.outcome === "transferred").map((result) => result.id));
      showToast(summarizeTransfer(results));
      getAttendanceToasts(attendances).forEach((toast) => showToast(toast));
    } catch (error) {
      console.error(error);
      showToast({ title: "Transfer failed", description: "Odoo did not respond. Try again in a moment.", type: "error" });
    } finally {
      setTransferIds(new Set());
    }
  }

  // The server reads the entries from the database, so pending saves go first.
  // Failed and cancelled rows stay selected for another run.
  async function handleReview() {
    try {
      await waitForSaves();
      const { title, description, hasFailed, retryIds } = await reviewRun.run(getSelectedFilledEntries());

      setSelectedIds(new Set(retryIds));
      showToast({ title, description: description || undefined, type: hasFailed ? "error" : "success" });
    } catch (error) {
      console.error(error);
      showToast({ title: "Review failed", description: "Claude did not respond. Try again in a moment.", type: "error" });
    }
  }

  // The row disappears at once, the request runs in the background. A row with
  // data can come back with "Undo" in the toast.
  function handleDelete(entryId: string) {
    const deleted = entries.find((entry) => entry.id === entryId)!;
    const deleting = waitForSaves().then(() => deleteEntry(entryId));

    setEntries((currentEntries) => currentEntries.filter((entry) => entry.id !== entryId));
    setSelectedIds((currentIds) => new Set([...currentIds].filter((id) => id !== entryId)));
    deleting.catch((error: unknown) => console.error(error));

    if (!isEntryEmpty(deleted)) {
      showToast({ title: "Row deleted", action: { children: "Undo", onClick: () => void handleUndoDelete(deleting, deleted) } });
    }
  }

  // Back at its place in the row order, with the values the server has.
  async function handleUndoDelete(deleting: Promise<void>, deleted: TimesheetEntry) {
    try {
      await deleting;
      const restored = await restoreEntry(deleted.id);

      setEntries((currentEntries) => [...currentEntries, restored].sort((a, b) => a.sorting - b.sorting));
    } catch (error) {
      console.error(error);
      showToast({ title: "The row could not be restored", type: "error" });
    }
  }

  // New rows are saved right away, so they are still there after a reload.
  function handleAddRows() {
    const newEntries = createEmptyEntries(ADDED_ROW_COUNT, getNextSorting(entries));

    setEntries((currentEntries) => [...currentEntries, ...newEntries]);
    newEntries.forEach((entry) => trackSave(saveEntry(page.id, entry)));
  }

  const isToday = page.date === formatDate(new Date());
  const selectedCount = selectedIds.size;
  const totals = getTotals(entries);
  const filledEntries = entries.filter((entry) => !isEntryEmpty(entry));
  const statuses = filledEntries.map((entry) => getEntryStatus(entry, page.date));
  const reviewedCount = statuses.filter((status) => status !== "open").length;
  const transferredCount = statuses.filter((status) => status === "transferred").length;
  const failedCount = statuses.filter((status) => status === "error").length;
  const openCount = statuses.filter((status) => status === "open").length;
  const notInOdooCount = filledEntries.length - transferredCount;
  const shownEntries = entries.filter((entry) => isInTab(entry, tab, page.date));
  // The dialog pages through the filled entries; an empty one stays while it is open.
  const dialogEntries = entries.filter((entry) => !isEntryEmpty(entry) || entry.id === openEntryId);
  const dialogPosition = dialogEntries.findIndex((entry) => entry.id === openEntryId);
  const goToDialogEntry = (position: number) =>
    position >= 0 && position < dialogEntries.length ? () => setOpenEntryId(dialogEntries[position].id) : null;

  return (
    <>
      <PageHeader
        text={
          <DatePager
            pageId={page.id}
            date={page.date}
            isToday={isToday}
            pages={pages}
            duration={totals.duration}
            onOpenArchive={() => setIsArchiveOpen(true)}
            neighbors={neighbors}
            onNavigate={onNavigate}
          />
        }
        actions={
          <>
            <Button.Split>
              <Button
                icon={PlusIcon}
                disabled={hasTodayPage}
                data-tooltip={hasTodayPage ? "Today’s page exists" : "New page for today"}
                onClick={onNew}
              >
                New
              </Button>
              <TimesheetNewForDate onCreate={onNewForDate} />
            </Button.Split>
            <TimesheetMoreMenu isToday={isToday} isArchived={page.archived} onArchive={onArchive} />
          </>
        }
      />
      {page.archived && (
        <Notice icon={ArchiveIcon} text="This page is archived and hidden from the pagination.">
          <Button size="small" icon={ArchiveRestoreIcon} onClick={() => void onRestore(page).catch(() => undefined)}>
            Restore
          </Button>
        </Notice>
      )}
      <MetaList>
        <MetaListItem term="Booked">{totals.duration} h</MetaListItem>
        <MetaListItem term="Time">{totals.startTime ? `${totals.startTime} – ${totals.endTime || "…"}` : "–"}</MetaListItem>
        <MetaListItem term="Reviewed">
          {reviewedCount} of {filledEntries.length}
        </MetaListItem>
        <MetaListItem term="In Odoo">
          {transferredCount} of {filledEntries.length}
          {failedCount > 0 && (
            <Tag variant="quiet">
              <EntryStatusErrorIcon />
              {failedCount} failed
            </Tag>
          )}
        </MetaListItem>
      </MetaList>
      <Tabs value={tab} onValueChange={(value: SheetTab) => setTab(value)}>
        <Tabs.Toolbar>
          <Tabs.List aria-label="Filter">
            <Tabs.Tab value="all">
              All <Indicator>{filledEntries.length}</Indicator>
            </Tabs.Tab>
            <Tabs.Tab value="open">
              Not reviewed <Indicator>{openCount}</Indicator>
            </Tabs.Tab>
            <Tabs.Tab value="odoo">
              Not in Odoo <Indicator isPrimary={notInOdooCount > 0}>{notInOdooCount}</Indicator>
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.Toolbar>
        {SHEET_TABS.map((value) => (
          <Tabs.Panel key={value} value={value}>
            <Section isTight aria-label="Bookings">
              <ListSectionPanel>
                {shownEntries.length > 0 ? (
                  <TimesheetTable
                    date={page.date}
                    entries={shownEntries}
                    isFiltered={tab !== "all"}
                    selectedIds={selectedIds}
                    flashIds={flashIds}
                    runningIds={isTransferring ? transferIds : new Set(reviewRun.progress ? [reviewRun.progress.entryId] : [])}
                    runningLabel={isTransferring ? "Transferring" : "Reviewing"}
                    onSelectionChange={setSelectedIds}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onTicketSave={handleTicketSave}
                    onDelete={handleDelete}
                    onOpen={setOpenEntryId}
                    onAddRows={handleAddRows}
                    isBusy={isBusy}
                  />
                ) : (
                  <EmptyState icon={CircleCheckIcon}>{EMPTY_TEXTS[tab]}</EmptyState>
                )}
              <ActionBar placement="panel">
                <Button
                  variant="primary"
                  icon={UploadIcon}
                  isLoading={isTransferring}
                  disabled={selectedCount === 0 || isBusy}
                  onClick={handleTransfer}
                >
                  Transfer to Odoo
                </Button>
                <Button icon={SparklesIcon} isLoading={isReviewing} disabled={selectedCount === 0 || isBusy} onClick={handleReview}>
                  Review texts
                </Button>
                {isReviewing && (
                  <Button variant="ghost" icon={XIcon} onClick={reviewRun.cancel}>
                    Cancel review
                  </Button>
                )}
                {/* Announced by screen readers, e.g. the progress of a run. */}
                <ActionBarNote role="status">
                  {reviewRun.progress
                    ? `Reviewing ${reviewRun.progress.current} of ${reviewRun.progress.total} …`
                    : isTransferring
                      ? "Transferring …"
                      : selectedCount > 0
                        ? `${selectedCount} selected`
                        : "Select rows to review or transfer them"}
                </ActionBarNote>
                <ActionBarSpacer />
                {selectedCount > 0 && !isBusy && (
                  <Button variant="ghost" icon={XIcon} onClick={() => setSelectedIds(new Set())}>
                    Clear selection
                  </Button>
                )}
              </ActionBar>
              </ListSectionPanel>
            </Section>
          </Tabs.Panel>
        ))}
      </Tabs>
      <ArchivedPagesDialog
        open={isArchiveOpen}
        onOpenChange={setIsArchiveOpen}
        onShow={(pageId) => {
          setIsArchiveOpen(false);
          onNavigate(pageId);
        }}
        onRestore={onRestore}
      />
      <TimesheetEntryDialog
        entry={entries.find((entry) => entry.id === openEntryId) ?? null}
        date={page.date}
        position={dialogPosition + 1}
        count={dialogEntries.length}
        onPrevious={goToDialogEntry(dialogPosition - 1)}
        onNext={goToDialogEntry(dialogPosition + 1)}
        onClose={() => setOpenEntryId(null)}
        onChange={(field, value) => handleChange(openEntryId!, field, value)}
        onBlur={(field) => handleBlur(openEntryId!, field)}
        onTicketSave={(ticket) => handleTicketSave(openEntryId!, ticket)}
        onUpdate={(update) => replaceEntry(openEntryId!, update)}
        waitForSaves={waitForSaves}
      />
    </>
  );
}
