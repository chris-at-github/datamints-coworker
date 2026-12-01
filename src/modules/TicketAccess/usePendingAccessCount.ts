"use client";

import { useEffect, useRef, useState } from "react";
import { TICKET_ACCESS_AREA } from "@/lib/areas";
import { formatOpenDraft, formatPendingRequest, type OpenDraft, type PendingRequest } from "./access";

const POLL_INTERVAL = 3_000;

// Sent after the user granted, rejected or revoked, so the count updates at once.
export const ACCESS_CHANGED_EVENT = "ticket-access-changed";

export function notifyAccessChanged(): void {
  window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT));
}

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

// The number of pending requests and open customer message drafts, polled
// while a Co-Worker tab is open; every request and every new or overwritten
// draft since the last poll gets its own notification. The first answer only
// sets the base, so a reload does not notify again.
export function usePendingAccessCount(): number {
  const [count, setCount] = useState(0);
  const seenIds = useRef<Set<string> | null>(null);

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
        // The next poll tries again, e.g. while the dev server restarts.
        console.error(error);
      }
    }

    void load();
    const interval = window.setInterval(() => void load(), POLL_INTERVAL);
    const handleChange = () => void load();

    window.addEventListener(ACCESS_CHANGED_EVENT, handleChange);

    return () => {
      isActive = false;
      window.clearInterval(interval);
      window.removeEventListener(ACCESS_CHANGED_EVENT, handleChange);
    };
  }, []);

  return count;
}
