import { ArchiveIcon, EllipsisIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon/Icon";
import { Menu } from "@/components/Menu";

export type TimesheetMoreMenuProps = {
  // Today's and archived pages cannot be archived; the entry stays visible but disabled.
  isToday: boolean;
  isArchived: boolean;
  // Archives right away; the toast offers "Undo".
  onArchive: () => void;
};

// Further actions of the page behind three dots.
export function TimesheetMoreMenu({ isToday, isArchived, onArchive }: TimesheetMoreMenuProps) {
  const hint = isToday ? "Today’s page" : isArchived ? "Archived" : "";

  return (
    <Menu>
      <Menu.Trigger render={<Button.Icon icon={EllipsisIcon} aria-label="More" data-tooltip="More" data-tooltip-align="end" />} />
      <Menu.Popup>
        <Menu.Item disabled={hint !== ""} onClick={onArchive}>
          <Icon icon={ArchiveIcon} />
          Archive page
          {hint && <Menu.ItemMeta>{hint}</Menu.ItemMeta>}
        </Menu.Item>
      </Menu.Popup>
    </Menu>
  );
}
