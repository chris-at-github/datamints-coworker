"use client";

import { RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { Loading } from "@/components/Loading/Loading";
import { Section } from "@/components/Section/Section";
import { useToast } from "@/components/Toast/Toast";
import { formatDate, formatDay, formatDayLabel } from "@/lib/date";
import { createPage, fetchPage, findPageIdByDate, setPageArchived } from "./api";
import type { PageSummary, TimesheetPageResult } from "./entries";
import { TimesheetPage } from "./TimesheetPage";
import styles from "./TimeSheet.module.css";

type LoadState = { status: "loading" } | { status: "error" } | ({ status: "ready" } & TimesheetPageResult);

// A page created because there was none has no neighbours and is the latest page.
async function createFirstPage(): Promise<TimesheetPageResult> {
  const page = await createPage();

  return {
    page,
    neighbors: { newerId: null, olderId: null },
    latestDate: page.date,
    pages: [{ id: page.id, date: page.date, entryCount: 0, duration: "00:00" }],
  };
}

export type TimesheetProps = {
  // Without an id the latest page is shown.
  pageId?: string;
};

// Loads a day page in the background and renders it.
// If there is no page at all, one is created for today.
export function Timesheet({ pageId }: TimesheetProps) {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  // Counts up on "Try again", so the page loads again.
  const [loadCount, setLoadCount] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    // Strict Mode runs effects twice in development; the cancelled run must not
    // apply its result or create a second page.
    let ignore = false;

    async function load() {
      const result = await fetchPage(pageId);

      if (ignore) {
        return;
      }

      setState({ status: "ready", ...(result ?? (await createFirstPage())) });
    }

    load().catch((error: unknown) => {
      console.error(error);

      if (!ignore) {
        setState({ status: "error" });
      }
    });

    return () => {
      ignore = true;
    };
  }, [pageId, loadCount]);

  function handleRetry() {
    setState({ status: "loading" });
    setLoadCount((count) => count + 1);
  }

  // The new page gets its own URL, so a reload shows it again.
  async function handleNew() {
    try {
      const page = await createPage();

      router.push(`/timesheet/${page.id}`);
      showToast({ title: `Page of ${formatDayLabel(page.date)} created` });
    } catch (error) {
      console.error(error);
      showToast({ title: "The page could not be created", type: "error" });
    }
  }

  // At most one page per day: an existing page of the date is opened instead.
  async function handleNewForDate(date: string) {
    try {
      const existingId = await findPageIdByDate(date);

      if (existingId) {
        router.push(`/timesheet/${existingId}`);
        showToast({
          title: `The page of ${formatDayLabel(date)} exists already`,
          description: "It is opened instead.",
          type: "info",
        });
      } else {
        router.push(`/timesheet/${(await createPage(date)).id}`);
        showToast({ title: `Page of ${formatDayLabel(date)} created` });
      }
    } catch (error) {
      console.error(error);
      showToast({ title: "The page could not be created", type: "error" });
    }
  }

  // Opens the latest page that is left; without any, a page for today is created
  // like on the very first start. Pushing "/timesheet" would not reload if that
  // URL is already open. "Undo" restores the page and opens it again.
  async function handleArchive(archivedPageId: string, date: string) {
    try {
      await setPageArchived(archivedPageId, true);
      const latest = await fetchPage();

      router.push(`/timesheet/${latest?.page.id ?? (await createPage()).id}`);
      showToast({
        title: `${formatDay(date)} archived`,
        action: { children: "Undo", onClick: () => void handleUndoArchive(archivedPageId) },
      });
    } catch (error) {
      console.error(error);
      showToast({ title: "The page could not be archived", type: "error" });
    }
  }

  async function handleUndoArchive(archivedPageId: string) {
    try {
      await setPageArchived(archivedPageId, false);
      router.push(`/timesheet/${archivedPageId}`);
    } catch (error) {
      console.error(error);
      showToast({ title: "The page could not be restored", type: "error" });
    }
  }

  // The shown page or one from the dialog "Archived pages". The shown page is loaded again,
  // so the notice, its neighbours and the page menu are up to date; the entries in the table
  // stay as they are, as the page keeps its key. Rejects, so the dialog keeps a failed page.
  async function handleRestore(restored: Pick<PageSummary, "id" | "date">, shownPageId: string) {
    try {
      await setPageArchived(restored.id, false);
      const result = await fetchPage(shownPageId);

      if (result) {
        setState({ status: "ready", ...result });
      }

      showToast({ title: `${formatDay(restored.date)} restored` });
    } catch (error) {
      showToast({ title: "The page could not be restored", type: "error" });
      throw error;
    }
  }

  // Like "New", every page gets a history entry, so the browser's back button pages back.
  function handleNavigate(targetPageId: string) {
    router.push(`/timesheet/${targetPageId}`);
  }

  if (state.status === "loading") {
    return (
      <Section isTight>
        <Loading>Loading the timesheet …</Loading>
      </Section>
    );
  }

  if (state.status === "error") {
    return (
      <Section isTight>
        <Alert variant="error">The timesheet could not be loaded. Odoo did not respond.</Alert>
        <p className={styles["time-sheet__footer"]}>
          <Button size="small" icon={RefreshCwIcon} onClick={handleRetry}>
            Try again
          </Button>
        </p>
      </Section>
    );
  }

  return (
    <TimesheetPage
      key={state.page.id}
      page={state.page}
      neighbors={state.neighbors}
      pages={state.pages}
      // Pages are created for today or earlier, so the latest date tells whether today's page exists.
      hasTodayPage={state.latestDate === formatDate(new Date())}
      onNew={handleNew}
      onNewForDate={handleNewForDate}
      onNavigate={handleNavigate}
      onArchive={() => handleArchive(state.page.id, state.page.date)}
      onRestore={(restored) => handleRestore(restored, state.page.id)}
    />
  );
}
