"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ComponentProps } from "react";
import { mergeClassName, mergeStateClassName } from "@/lib/class-names";
import styles from "./Menu.module.css";

// Client component: the parts merge className functions, see Button.tsx.
// index.tsx assembles them as Menu.Trigger etc.

export type MenuProps = BaseMenu.Root.Props;

export function Menu(props: MenuProps) {
  return <BaseMenu.Root {...props} />;
}

export type MenuTriggerProps = BaseMenu.Trigger.Props;

// Without styles: callers pass the own button via the render prop.
export function MenuTrigger(props: MenuTriggerProps) {
  return <BaseMenu.Trigger {...props} />;
}

export type MenuPopupProps = BaseMenu.Popup.Props &
  Pick<BaseMenu.Positioner.Props, "side" | "align" | "sideOffset">;

// Portal and positioner are always needed, so they are part of the popup.
// Right-aligned to the trigger by default; align="start" for the left edge (design: .menu--start).
export function MenuPopup({ className, side, align = "end", sideOffset = 4, ...props }: MenuPopupProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner className={styles["menu-positioner"]} side={side} align={align} sideOffset={sideOffset}>
        <BaseMenu.Popup className={mergeStateClassName(styles.menu, className)} data-theme="muted" {...props} />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export type MenuLinkItemProps = BaseMenu.LinkItem.Props;

// A real link as menu entry; pass render={<Link href="…" />} for client-side navigation.
export function MenuLinkItem({ className, ...props }: MenuLinkItemProps) {
  return <BaseMenu.LinkItem className={mergeStateClassName(styles.menu__item, className)} {...props} />;
}

export type MenuItemProps = BaseMenu.Item.Props;

// An action as menu entry, e.g. "Archive"; closes the menu on click.
export function MenuItem({ className, ...props }: MenuItemProps) {
  return <BaseMenu.Item className={mergeStateClassName(styles.menu__item, className)} {...props} />;
}

export type MenuSeparatorProps = BaseMenu.Separator.Props;

export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  return <BaseMenu.Separator className={mergeStateClassName(styles.menu__separator, className)} {...props} />;
}

// Right-aligned extra inside an entry, e.g. the booked hours of a page.
export function MenuItemMeta({ className, ...props }: ComponentProps<"span">) {
  return <span className={mergeClassName(styles["menu__item-meta"], className)} {...props} />;
}
