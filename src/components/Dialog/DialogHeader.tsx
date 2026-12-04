"use client";

import { type ComponentProps, type PointerEvent, useState } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Dialog.module.css";

// Same breakpoint as the desktop rules in Dialog.module.css.
const DESKTOP_QUERY = "(width > 60rem)";
// Controls in the header keep their own pointer behavior, e.g. the close button.
const INTERACTIVE_SELECTOR = "button, a, input, select, textarea, label";

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

// Title, subtitle and the close button. On the desktop the dialog can be moved by its header;
// the offset lives in --dialog-x / --dialog-y on the popup, which Base UI unmounts on close,
// so every opening starts centered again.
export function DialogHeader({ className, onPointerDown, ...props }: ComponentProps<"header">) {
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0 || !window.matchMedia(DESKTOP_QUERY).matches) return;
    if ((event.target as Element).closest(INTERACTIVE_SELECTOR)) return;

    const header = event.currentTarget;
    const popup = header.closest<HTMLElement>(`.${styles.dialog}`);
    if (!popup) return;

    const startX = event.clientX;
    const startY = event.clientY;
    const offsetX = parseFloat(popup.style.getPropertyValue("--dialog-x")) || 0;
    const offsetY = parseFloat(popup.style.getPropertyValue("--dialog-y")) || 0;
    // The dialog stays inside the window, at least with its whole header.
    const rect = popup.getBoundingClientRect();
    const minX = offsetX - rect.left;
    const maxX = offsetX + window.innerWidth - rect.right;
    const minY = offsetY - rect.top;
    const maxY = offsetY + window.innerHeight - rect.top - header.offsetHeight;

    const move = (moveEvent: globalThis.PointerEvent) => {
      popup.style.setProperty("--dialog-x", `${clamp(offsetX + moveEvent.clientX - startX, minX, maxX)}px`);
      popup.style.setProperty("--dialog-y", `${clamp(offsetY + moveEvent.clientY - startY, minY, maxY)}px`);
    };
    const end = () => {
      header.removeEventListener("pointermove", move);
      header.removeEventListener("pointerup", end);
      header.removeEventListener("pointercancel", end);
      setIsDragging(false);
    };

    header.setPointerCapture(event.pointerId);
    header.addEventListener("pointermove", move);
    header.addEventListener("pointerup", end);
    header.addEventListener("pointercancel", end);
    setIsDragging(true);
  };

  return (
    <header
      className={mergeClassName(styles["dialog__header"], isDragging ? styles["dialog__header--dragging"] : undefined, className)}
      onPointerDown={handlePointerDown}
      {...props}
    />
  );
}
