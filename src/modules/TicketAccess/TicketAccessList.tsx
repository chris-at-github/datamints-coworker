import { BanIcon, InboxIcon, KeyRoundIcon } from "lucide-react";
import { CardList, CardListItem } from "@/components/CardList/CardList";
import { Collapsible } from "@/components/Collapsible/Collapsible";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { InlineBar } from "@/components/InlineBar/InlineBar";
import { ListSection, ListSectionPanel } from "@/components/ListSection/ListSection";
import { formatDayDateTime } from "@/lib/date";
import { readTicketUrlTemplates } from "@/lib/odoo";
import type { TicketAccess } from "./access";
import { AccessActivity } from "./AccessActivity";
import { groupAccesses, IDLE_HOURS, lastActivity, nestAccesses } from "./access-groups";
import { AccessListRow } from "./AccessListRow";
import { AccessTicketCell } from "./AccessTicketCell";
import { NotificationPermission } from "./NotificationPermission";

export type TicketAccessListProps = {
  accesses: TicketAccess[];
};

// Cards of releases; a parent release and its subtasks share one card.
function AccessCards({ accesses }: { accesses: TicketAccess[] }) {
  const templates = readTicketUrlTemplates();

  return (
    <CardList>
      {nestAccesses(accesses).map((group) => (
        <CardListItem key={group[0].id}>
          {group.map((access, index) => {
            const isChild = index > 0;

            return (
              <AccessListRow
                key={access.id}
                access={access}
                isChild={isChild}
                main={
                  <AccessTicketCell
                    access={access}
                    templates={templates}
                    size={isChild ? "small" : "default"}
                    href={`/ticket-access/${access.id}`}
                    activity={<AccessActivity access={access} />}
                    isMuted={access.status === "revoked"}
                  />
                }
              />
            );
          })}
        </CardListItem>
      ))}
    </CardList>
  );
}

// Start of Ticket Access: what needs the user, the active releases and the revoked ones.
export function TicketAccessList({ accesses }: TicketAccessListProps) {
  const { needs, recent, idle, revoked } = groupAccesses(accesses);
  const idleSince = idle.length > 0 ? formatDayDateTime(lastActivity(idle[idle.length - 1])) : "";

  return (
    <>
      <NotificationPermission />
      <ListSection heading="Needs you" count={needs.length} isCountPrimary={needs.length > 0}>
        {needs.length > 0 ? (
          <ListSectionPanel>
            <AccessCards accesses={needs} />
          </ListSectionPanel>
        ) : (
          <EmptyState icon={InboxIcon}>
            Nothing waiting. When Claude Code finds a ticket number, for example in a commit, it asks for access with{" "}
            <code>ticket_access_request</code> and the request appears here.
          </EmptyState>
        )}
      </ListSection>
      <ListSection heading="Active" count={recent.length}>
        {recent.length > 0 ? (
          <ListSectionPanel>
            <AccessCards accesses={recent} />
          </ListSectionPanel>
        ) : (
          <EmptyState icon={KeyRoundIcon}>No active releases. Granted tickets show up here.</EmptyState>
        )}
        {idle.length > 0 && (
          <Collapsible summary={`No activity for more than ${IDLE_HOURS} h`} count={idle.length}>
            <InlineBar>
              <span>
                {idle.length} {idle.length === 1 ? "release has" : "releases have"} not been used since {idleSince}.
              </span>
            </InlineBar>
            <AccessCards accesses={idle} />
          </Collapsible>
        )}
      </ListSection>
      <ListSection isTight aria-label="Revoked and rejected">
        {revoked.length > 0 ? (
          <Collapsible summary="Revoked and rejected" count={revoked.length}>
            <AccessCards accesses={revoked} />
          </Collapsible>
        ) : (
          <EmptyState icon={BanIcon}>Nothing revoked yet.</EmptyState>
        )}
      </ListSection>
    </>
  );
}
