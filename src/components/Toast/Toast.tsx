"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import styles from "./Toast.module.css";

// Toasts disappear after about 4 s; with an action (e.g. "Undo") they stay 7 s.
const TIMEOUT = 4000;
const TIMEOUT_WITH_ACTION = 7000;

export type ToastType = "success" | "error" | "info";

const icons: Record<ToastType, IconComponent> = {
  success: CircleCheckIcon,
  error: CircleAlertIcon,
  info: InfoIcon,
};

// Wraps the app once (root layout); renders the region at the end of <body>.
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <BaseToast.Provider timeout={TIMEOUT}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport className={styles["toast-region"]}>
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

// Extra data of a toast, see ShowToastOptions.
type ToastData = { icon?: IconComponent };

function ToastList() {
  const { toasts } = BaseToast.useToastManager();

  return toasts.map((toast) => (
    <BaseToast.Root key={toast.id} toast={toast} className={styles.toast} data-theme="dark">
      <Icon icon={(toast.data as ToastData | undefined)?.icon ?? icons[toast.type as ToastType] ?? CircleCheckIcon} />
      <div className={styles["toast__body"]}>
        <BaseToast.Title className={styles["toast__title"]} render={<span />} />
        <BaseToast.Description render={<span />} />
      </div>
      {toast.actionProps && <BaseToast.Action className={styles["toast__action"]} />}
    </BaseToast.Root>
  ));
}

export type ShowToastOptions = {
  title: ReactNode;
  // Second line, e.g. "1 skipped (No ticket), 1 failed".
  description?: ReactNode;
  type?: ToastType;
  // Instead of the icon of the type, e.g. a Ban icon after revoking.
  icon?: IconComponent;
  // E.g. { children: "Undo", onClick: restore }.
  action?: ComponentPropsWithoutRef<"button">;
};

// Shows a toast from a client component, e.g. after an action: const { showToast } = useToast().
export function useToast() {
  const manager = BaseToast.useToastManager();

  const showToast = ({ title, description, type = "success", icon, action }: ShowToastOptions) =>
    manager.add<ToastData>({
      title,
      description,
      type,
      data: { icon },
      actionProps: action,
      timeout: action ? TIMEOUT_WITH_ACTION : TIMEOUT,
    });

  return { showToast, closeToast: manager.close };
}
