"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isAreaActive, TICKET_ACCESS_AREA } from "@/lib/areas";
import { formatOpenDraft, formatPendingRequest, type OpenDraft, type PendingRequest } from "./access";

// Shows a browser notification if the user allowed it; the tag lets the
// browser replace a duplicate from another tab. A click opens the path.
function showNotification(body: string, tag: string, path: string): void {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const notification = new Notification("Ticket Access", { body, tag });

  notification.onclick = () => {
    window.focus();
    window.location.assign(path);
  };
}

// A draft written again by Claude Code gets a new key and notifies again.
const draftKey = (draft: OpenDraft) => `draft-${draft.accessId}-${draft.draftedAt}`;

// The number of pending requests and open customer message drafts. The
// server pushes a change event over Server-Sent Events whenever Ticket Access
// data changes; the hook then reads the pending items once, notifies about
// every request and every new or overwritten draft since the last read and
// renders an open Ticket Access page again. The first read only sets the
// base, so a reload does not notify again. EventSource reconnects by itself,
// e.g. after a dev server restart, and every (re)open reads once to catch up.
export function usePendingAccessCount(): number {
  const router = useRouter();
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const seenIds = useRef<Set<string> | null>(null);

  // Read in the event handler, so a navigation does not reconnect.
  const isOnTicketAccess = useRef(false);

  useEffect(() => {
    isOnTicketAccess.current = isAreaActive(TICKET_ACCESS_AREA, pathname);
  }, [pathname]);

  useEffect(() => {
    let isActive = true;

    async function load() {
      try {
        const response = await fetch("/api/ticket-access/pending", { cache: "no-store" });

        if (!response.ok || !isActive) {
          return;
        }

        const { requests, drafts } = (await response.json()) as { requests: PendingRequest[]; drafts: OpenDraft[] };

        if (seenIds.current !== null) {
          const seen = seenIds.current;

          requests
            .filter((request) => !seen.has(request.id))
            .forEach((request) => showNotification(formatPendingRequest(request), `ticket-access-${request.id}`, TICKET_ACCESS_AREA.path));
          drafts
            .filter((draft) => !seen.has(draftKey(draft)))
            .forEach((draft) => showNotification(formatOpenDraft(draft), draftKey(draft), `${TICKET_ACCESS_AREA.path}/${draft.accessId}`));
        }

        // Only the current keys, so the set does not grow over time.
        seenIds.current = new Set([...requests.map((request) => request.id), ...drafts.map(draftKey)]);
        setCount(requests.length + drafts.length);
      } catch (error) {
        // The next event or reconnect tries again.
        console.error(error);
      }
    }

    const events = new EventSource("/api/ticket-access/events");

    events.onopen = () => void load();
    events.addEventListener("change", () => {
      void load();

      if (isOnTicketAccess.current) {
        router.refresh();
      }
    });

    return () => {
      isActive = false;
      events.close();
    };
  }, [router]);

  return count;
}
