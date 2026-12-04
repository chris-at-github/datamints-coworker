"use client";

import { SproutIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon/Icon";
import { NavigationGroup, NavigationLink } from "@/components/Navigation/Navigation";
import { AREA_GROUPS, isAreaActive, TICKET_ACCESS_AREA } from "@/lib/areas";
import { mergeClassName } from "@/lib/class-names";
import { usePendingAccessCount } from "@/modules/TicketAccess/usePendingAccessCount";
import styles from "./AppShell.module.css";

// The frame of every page: brand and navigation between the tools in the sidebar, the page in <main>.
// The client needs the path to mark the active entry and follows the pending requests of
// Ticket Access for its counter. Carries the global .page class (layout layer, stacking context
// for portalled popups); its own grid wins as unlayered module CSS.
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pendingCount = usePendingAccessCount();

  return (
    <div className={mergeClassName("page", styles.app)}>
      <aside className={styles.app__sidebar} data-theme="muted">
        <div className={styles.brand}>
          <span className={styles.brand__logo} data-theme="dark" aria-hidden="true">
            <Icon icon={SproutIcon} />
          </span>
          <span className={styles.brand__name}>
            Co-Worker<span className={styles.brand__claim}>datamints</span>
          </span>
        </div>
        <nav className={styles.app__navigation} aria-label="Main">
          {AREA_GROUPS.map((group) => (
            <NavigationGroup key={group.name} label={group.name}>
              {group.areas.map((area) => {
                const count = area === TICKET_ACCESS_AREA ? pendingCount : undefined;
                return (
                  <NavigationLink
                    key={area.path}
                    href={area.path}
                    icon={area.icon}
                    label={area.name}
                    isActive={isAreaActive(area, pathname)}
                    count={count}
                    isCountPrimary
                    countLabel={count === 1 ? "1 item needs you" : `${count} items need you`}
                  />
                );
              })}
            </NavigationGroup>
          ))}
        </nav>
      </aside>
      <main className={styles.app__main} data-theme="default">
        {children}
      </main>
    </div>
  );
}
