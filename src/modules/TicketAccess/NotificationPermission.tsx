"use client";

import { BellIcon, BellOffIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice/Notice";
import { useToast } from "@/components/Toast/Toast";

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
  const { showToast } = useToast();

  async function enable() {
    const result = await Notification.requestPermission();

    setRequested(result);

    if (result === "granted") {
      showToast({ title: "Notifications on", description: "You get a notification for new requests and drafts.", icon: BellIcon });
    }
  }

  if (permission === null || permission === "granted") {
    return null;
  }

  if (permission === "unsupported") {
    return (
      <Notice icon={BellOffIcon} text="This browser does not show notifications. Keep an eye on the counter in the sidebar." />
    );
  }

  if (permission === "denied") {
    return (
      <Notice
        icon={BellOffIcon}
        text="Notifications are blocked. Allow them for this site in your browser settings to hear about new requests."
      />
    );
  }

  return (
    <Notice
      icon={BellIcon}
      text="Get a browser notification when Claude Code requests a ticket, as long as a Co-Worker tab is open."
    >
      <Button size="small" icon={BellIcon} onClick={() => void enable()}>
        Enable notifications
      </Button>
    </Notice>
  );
}
