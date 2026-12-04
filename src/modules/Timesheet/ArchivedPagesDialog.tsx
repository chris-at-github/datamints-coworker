"use client";

import { ArchiveRestoreIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { CardList, CardListItem } from "@/components/CardList/CardList";
import { Dialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { ListRow } from "@/components/ListRow/ListRow";
import { Loading } from "@/components/Loading/Loading";
import { Ticket } from "@/components/Ticket/Ticket";
import { formatDayLabel } from "@/lib/date";
import { fetchArchivedPages } from "./api";
import { ARCHIVE_LISTED_DAYS, type PageSummary } from "./entries";

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; pages: PageSummary[] };

export type ArchivedPagesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShow: (pageId: string) => void;
  // Restores the page and shows the toast; rejects if it failed.
  onRestore: (page: PageSummary) => Promise<void>;
};

// The archived pages, loaded every time the dialog opens; a restored page leaves the list.
export function ArchivedPagesDialog({ open, onOpenChange, onShow, onRestore }: ArchivedPagesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Popup>
        <Dialog.Header>
          <Dialog.Title>Archived pages</Dialog.Title>
          <Dialog.Subtitle>Last {ARCHIVE_LISTED_DAYS} days, newest first</Dialog.Subtitle>
          <Dialog.Close />
        </Dialog.Header>
        <Dialog.Body isSingle>{open && <ArchivedPageList onShow={onShow} onRestore={onRestore} />}</Dialog.Body>
      </Dialog.Popup>
    </Dialog>
  );
}

function ArchivedPageList({ onShow, onRestore }: Pick<ArchivedPagesDialogProps, "onShow" | "onRestore">) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let ignore = false;

    fetchArchivedPages().then(
      (pages) => !ignore && setState({ status: "ready", pages }),
      (error: unknown) => {
        console.error(error);

        if (!ignore) {
          setState({ status: "error" });
        }
      },
    );

    return () => {
      ignore = true;
    };
  }, []);

  async function handleRestore(page: PageSummary) {
    try {
      await onRestore(page);
      setState((current) =>
        current.status === "ready" ? { ...current, pages: current.pages.filter((listed) => listed.id !== page.id) } : current,
      );
    } catch (error) {
      console.error(error);
    }
  }

  if (state.status === "loading") {
    return <Loading>Loading the archived pages …</Loading>;
  }

  if (state.status === "error") {
    return <Alert variant="error">The archived pages could not be loaded.</Alert>;
  }

  if (state.pages.length === 0) {
    return <EmptyState>No archived pages in the last {ARCHIVE_LISTED_DAYS} days.</EmptyState>;
  }

  return (
    <CardList>
      {state.pages.map((page) => (
        <CardListItem key={page.id}>
          <ListRow
            main={
              <Ticket
                title={formatDayLabel(page.date)}
                number={`${page.entryCount} entries`}
                project={`${page.duration} h`}
                size="default"
              />
            }
            actions={
              <>
                <Button size="small" aria-label={`Show ${formatDayLabel(page.date)}`} onClick={() => onShow(page.id)}>
                  Show
                </Button>
                <Button
                  size="small"
                  icon={ArchiveRestoreIcon}
                  aria-label={`Restore ${formatDayLabel(page.date)}`}
                  onClick={() => void handleRestore(page)}
                >
                  Restore
                </Button>
              </>
            }
          />
        </CardListItem>
      ))}
    </CardList>
  );
}
