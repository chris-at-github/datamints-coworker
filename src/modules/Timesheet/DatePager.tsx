import { ArchiveRestoreIcon, CalendarIcon, CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon/Icon";
import { Menu } from "@/components/Menu";
import { PageHeaderTitle } from "@/components/PageHeader/PageHeader";
import { Tag } from "@/components/Tag/Tag";
import { formatDay, formatDayLabel, formatWeekday } from "@/lib/date";
import type { PageSummary, TimesheetNeighbors } from "./entries";
import styles from "./DatePager.module.css";

export type DatePagerProps = {
  // The shown page; an archived page is not in pages, so no entry is current.
  pageId: string;
  date: string;
  isToday: boolean;
  // All non-archived pages, newest first.
  pages: PageSummary[];
  // Booked time of the shown page while it is edited, e.g. "06:15".
  duration: string;
  neighbors: TimesheetNeighbors;
  onNavigate: (pageId: string) => void;
  onOpenArchive: () => void;
};

// Left leads to the newer page, right to the older one; without a target the button stays
// visible but disabled, so the header does not shift. The date opens the list of all pages.
export function DatePager({
  pageId,
  date,
  isToday,
  pages,
  duration,
  neighbors: { newerId, olderId },
  onNavigate,
  onOpenArchive,
}: DatePagerProps) {
  return (
    <div className={styles["date-pager"]}>
      <Button.Icon
        icon={ChevronLeftIcon}
        variant="ghost"
        aria-label="Newer page"
        data-tooltip="Newer page"
        disabled={!newerId}
        onClick={() => newerId && onNavigate(newerId)}
      />
      <Menu>
        <PageHeaderTitle>
          <span className="visually-hidden">Timesheet, </span>
          <Menu.Trigger className={styles["date-pager__current"]}>
            <span className={styles["date-pager__weekday"]}>{formatWeekday(date)}</span>
            <time dateTime={date}>{formatDay(date)}</time>
            <Icon icon={ChevronDownIcon} />
          </Menu.Trigger>
        </PageHeaderTitle>
        <Menu.Popup align="start">
          {pages.map((page) => (
            <Menu.LinkItem
              key={page.id}
              render={<Link href={`/timesheet/${page.id}`} />}
              aria-current={page.id === pageId ? "page" : undefined}
              closeOnClick
            >
              <Icon icon={page.id === pageId ? CheckIcon : CalendarIcon} />
              {formatDayLabel(page.date)}
              <Menu.ItemMeta>{page.id === pageId ? duration : page.duration} h</Menu.ItemMeta>
            </Menu.LinkItem>
          ))}
          <Menu.Separator />
          <Menu.Item onClick={onOpenArchive}>
            <Icon icon={ArchiveRestoreIcon} />
            Archived pages
          </Menu.Item>
        </Menu.Popup>
      </Menu>
      <Button.Icon
        icon={ChevronRightIcon}
        variant="ghost"
        aria-label="Older page"
        data-tooltip="Older page"
        disabled={!olderId}
        onClick={() => olderId && onNavigate(olderId)}
      />
      {isToday && <Tag variant="quiet">Today</Tag>}
    </div>
  );
}
