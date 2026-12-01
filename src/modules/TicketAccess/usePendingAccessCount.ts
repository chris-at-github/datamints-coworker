"use client";

import { useEffect, useRef, useState } from "react";
import { TICKET_ACCESS_AREA } from "@/lib/areas";
import { formatPendingRequest, type PendingRequest } from "./access";

const POLL_INTERVAL = 3_000;

// Sent after the user granted, rejected or revoked, so the count updates at once.
export const ACCESS_CHANGED_EVENT = "ticket-access-changed";

export function notifyAccessChanged(): void {
  window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT));
}

// Shows a browser notification for one request if the user allowed it; the
// tag per request lets the browser replace a duplicate from another tab. A
// click opens the area.
function showNotification(request: PendingRequest): void {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const notification = new Notification("Ticket Access", {
    body: formatPendingRequest(request),
    tag: `ticket-access-${request.id}`,
  });

  notification.onclick = () => {
    window.focus();
    window.location.assign(TICKET_ACCESS_AREA.path);
  };
}

// The number of pending requests, polled while a Co-Worker tab is open; every
// request that is new since the last poll gets its own notification. The
// first answer only sets the base, so a reload does not notify again.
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

        const { requests } = (await response.json()) as { requests: PendingRequest[] };

        if (seenIds.current !== null) {
          const seen = seenIds.current;

          requests.filter((request) => !seen.has(request.id)).forEach(showNotification);
        }

        // Only the current requests, so the set does not grow over time.
        seenIds.current = new Set(requests.map((request) => request.id));
        setCount(requests.length);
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
