import { BanIcon, InboxIcon, KeyRoundIcon } from "lucide-react";
import { CardList, CardListItem } from "@/components/CardList/CardList";
import { Collapsible } from "@/components/Collapsible/Collapsible";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Indicator } from "@/components/Indicator/Indicator";
import { InlineBar } from "@/components/InlineBar/InlineBar";
import { ListSection, ListSectionPanel } from "@/components/ListSection/ListSection";
import { Tabs } from "@/components/Tabs";
import { formatDayDateTime } from "@/lib/date";
import { readTicketUrlTemplates } from "@/lib/odoo";
import type { TicketAccess } from "./access";
import { AccessActivity } from "./AccessActivity";
import { AccessFlashProvider } from "./AccessFlash";
import { findAskedAgain, groupAccesses, IDLE_HOURS, lastActivity, nestAccesses, splitIdle } from "./access-groups";
import { AccessListRow } from "./AccessListRow";
import { AccessTicketCell } from "./AccessTicketCell";
import { NotificationPermission } from "./NotificationPermission";

export type TicketAccessListProps = {
  accesses: TicketAccess[];
};

// Cards of releases; a parent release and its subtasks share one card.
function AccessCards({ accesses, askedAgain }: { accesses: TicketAccess[]; askedAgain?: Set<string> }) {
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
                    isAskedAgain={askedAgain?.has(access.id)}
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

// Only pending requests can be asked again.
function NeedsSection({ needs, askedAgain }: { needs: TicketAccess[]; askedAgain: Set<string> }) {
  return (
    <ListSection heading="Needs you" count={needs.length} isCountPrimary={needs.length > 0}>
      {needs.length > 0 ? (
        <ListSectionPanel>
          <AccessCards accesses={needs} askedAgain={askedAgain} />
        </ListSectionPanel>
      ) : (
        <EmptyState icon={InboxIcon}>
          Nothing waiting. When Claude Code finds a ticket number, for example in a commit, it asks for access with{" "}
          <code>ticket_access_request</code> and the request appears here.
        </EmptyState>
      )}
    </ListSection>
  );
}

// Recent releases, then the idle ones in a collapsible.
function ActiveSection({ accesses }: { accesses: TicketAccess[] }) {
  const { recent, idle } = splitIdle(accesses);
  const idleSince = idle.length > 0 ? formatDayDateTime(lastActivity(idle[idle.length - 1])) : "";

  return (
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
  );
}

// Tight below the other sections in "All".
function RevokedSection({ revoked, isTight }: { revoked: TicketAccess[]; isTight?: boolean }) {
  return (
    <ListSection isTight={isTight} aria-label="Revoked and rejected">
      {revoked.length > 0 ? (
        <Collapsible summary="Revoked and rejected" count={revoked.length}>
          <AccessCards accesses={revoked} />
        </Collapsible>
      ) : (
        <EmptyState icon={BanIcon}>Nothing revoked yet.</EmptyState>
      )}
    </ListSection>
  );
}

// Start of Ticket Access: what needs the user, the active releases and the revoked ones,
// filtered by tabs. The panels are rendered here on the server; the tabs only switch them.
export function TicketAccessList({ accesses }: TicketAccessListProps) {
  const { needs, allActive, active, revoked } = groupAccesses(accesses);
  const askedAgain = findAskedAgain(accesses);

  return (
    <AccessFlashProvider>
      <NotificationPermission />
      <Tabs defaultValue="all">
        <Tabs.Toolbar>
          <Tabs.List aria-label="Filter releases">
            <Tabs.Tab value="all">All</Tabs.Tab>
            <Tabs.Tab value="needs">
              Needs you <Indicator isPrimary={needs.length > 0}>{needs.length}</Indicator>
            </Tabs.Tab>
            <Tabs.Tab value="active">
              Active <Indicator>{allActive.length}</Indicator>
            </Tabs.Tab>
            <Tabs.Tab value="revoked">
              Revoked <Indicator>{revoked.length}</Indicator>
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.Toolbar>
        <Tabs.Panel value="all">
          <NeedsSection needs={needs} askedAgain={askedAgain} />
          <ActiveSection accesses={active} />
          <RevokedSection revoked={revoked} isTight />
        </Tabs.Panel>
        <Tabs.Panel value="needs">
          <NeedsSection needs={needs} askedAgain={askedAgain} />
        </Tabs.Panel>
        <Tabs.Panel value="active">
          <ActiveSection accesses={allActive} />
        </Tabs.Panel>
        <Tabs.Panel value="revoked">
          <RevokedSection revoked={revoked} />
        </Tabs.Panel>
      </Tabs>
    </AccessFlashProvider>
  );
}
