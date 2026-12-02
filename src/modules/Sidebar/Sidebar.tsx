"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon/Icon";
import { AREA_GROUPS, isAreaActive, TICKET_ACCESS_AREA } from "@/lib/areas";
import { usePendingAccessCount } from "@/modules/TicketAccess/usePendingAccessCount";
import styles from "./Sidebar.module.css";

// Fixed navigation between the tools; the client needs the path to mark the
// active entry and follows the pending requests of Ticket Access for its badge.
export function Sidebar() {
  const pathname = usePathname();
  const pendingCount = usePendingAccessCount();

  return (
    <nav className={styles.sidebar} aria-label="Tools">
      {AREA_GROUPS.map((group, index) => (
        <div key={group.name ?? index} className={styles.sidebar__group}>
          {group.name && <div className={styles["sidebar__group-name"]}>{group.name}</div>}
          <ul className={styles.sidebar__list}>
            {group.areas.map((area) => (
              <li key={area.path}>
                <Link
                  href={area.path}
                  className={styles.sidebar__link}
                  aria-current={isAreaActive(area, pathname) ? "page" : undefined}
                >
                  <span className={styles.sidebar__icon}>
                    <Icon icon={area.icon} />
                    {area === TICKET_ACCESS_AREA && pendingCount > 0 && (
                      <span className={styles.sidebar__badge} aria-hidden="true">
                        {pendingCount}
                      </span>
                    )}
                  </span>
                  {area.name}
                  {area === TICKET_ACCESS_AREA && pendingCount > 0 && (
                    <span className="visually-hidden">, {pendingCount} waiting for you</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
