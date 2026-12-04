"use client";

import { ArchiveRestoreIcon, CheckIcon, ChevronDownIcon, MessageSquareIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon/Icon";
import { Menu } from "@/components/Menu";
import { Popover } from "@/components/Popover";
import styles from "../../prototype.module.css";

// Client component: menu and popover open on their triggers.
export function MenuPopoverDemo() {
  return (
    <div className={styles.specimen__row}>
      <Menu>
        <Menu.Trigger render={<Button />}>
          <span>Tue 01.12.2026</span>
          <Icon icon={ChevronDownIcon} />
        </Menu.Trigger>
        <Menu.Popup align="start">
          <Menu.Item aria-current="true">
            <Icon icon={CheckIcon} />
            Tue 01.12.2026
            <Menu.ItemMeta>09:30 h</Menu.ItemMeta>
          </Menu.Item>
          <Menu.Item>
            Mon 30.11.2026
            <Menu.ItemMeta>07:45 h</Menu.ItemMeta>
          </Menu.Item>
          <Menu.Item disabled>Fri 27.11.2026</Menu.Item>
          <Menu.Separator />
          <Menu.Item>
            <Icon icon={ArchiveRestoreIcon} />
            Archived pages
          </Menu.Item>
        </Menu.Popup>
      </Menu>
      <Popover>
        <Popover.Trigger
          render={
            <Button.Icon
              icon={MessageSquareIcon}
              variant="ghost"
              aria-label="Internal booking text"
              data-tooltip="Internal booking text"
            />
          }
        />
        <Popover.Popup>
          <Field>
            <Field.Label>Internal booking text</Field.Label>
            <Field.Textarea isCompact rows={3} />
          </Field>
          <Popover.Footer>
            <Popover.Close render={<Button size="small" />}>Done</Popover.Close>
          </Popover.Footer>
        </Popover.Popup>
      </Popover>
    </div>
  );
}
