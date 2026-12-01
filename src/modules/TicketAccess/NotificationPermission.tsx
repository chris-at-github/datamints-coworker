"use client";

import { useSyncExternalStore, useState } from "react";
import { Button } from "@/components/Button";
import styles from "./TicketAccess.module.css";

type Permission = NotificationPermission | "unsupported";

// The permission is read in the browser only; the server renders nothing.
function readPermission(): Permission {
  return "Notification" in window ? Notification.permission : "unsupported";
}

const subscribe = () => () => {};

// Asks for the notification permission on a click, as browsers require; a
// request on page load would be blocked or annoy.
export function NotificationPermission() {
  const initial = useSyncExternalStore(subscribe, readPermission, () => null);
  const [requested, setRequested] = useState<Permission | null>(null);
  const permission = requested ?? initial;

  if (permission === null || permission === "granted") {
    return null;
  }

  if (permission === "unsupported") {
    return <p className={styles["ticket-access__hint"]}>This browser shows no notifications for new requests.</p>;
  }

  if (permission === "denied") {
    return (
      <p className={styles["ticket-access__hint"]}>
        Notifications are blocked. Allow them in the site settings of the browser to hear about new requests.
      </p>
    );
  }

  return (
    <p className={styles["ticket-access__hint"]}>
      <Button onClick={() => void Notification.requestPermission().then(setRequested)}>Enable notifications</Button>
      Get a browser notification when Claude Code requests a ticket, as long as a Co-Worker tab is open.
    </p>
  );
}
