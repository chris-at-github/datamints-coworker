"use client";

import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast/Toast";
import styles from "../../prototype.module.css";

// Client component: the buttons show toasts through the provider in the root layout.
export function ToastDemo() {
  const { showToast } = useToast();

  return (
    <div className={styles.specimen__row}>
      <Button onClick={() => showToast({ title: "7 transferred", description: "1 skipped (No ticket), 1 failed" })}>
        Show toast
      </Button>
      <Button
        onClick={() =>
          showToast({
            title: "„AUKOM excel file request“ archived",
            action: { children: "Undo", onClick: () => showToast({ title: "Restored" }) },
          })
        }
      >
        With action
      </Button>
      <Button onClick={() => showToast({ type: "error", title: "Odoo did not respond" })}>Error</Button>
    </div>
  );
}
