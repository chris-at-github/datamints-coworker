import { CircleCheckIcon, InboxIcon } from "lucide-react";
import { CardList, CardListItem } from "@/components/CardList/CardList";
import { Collapsible } from "@/components/Collapsible/Collapsible";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Indicator } from "@/components/Indicator/Indicator";
import { InlineBar } from "@/components/InlineBar/InlineBar";
import { ListSection, ListSectionPanel } from "@/components/ListSection/ListSection";
import { Tabs } from "@/components/Tabs";
import { readTicketUrlTemplates } from "@/lib/odoo";
import { RequirementCell } from "./RequirementCell";
import { groupRequirements, RECENT_DAYS } from "./requirement-groups";
import { RequirementArchiveAll } from "./RequirementArchiveAll";
import { RequirementListRow } from "./RequirementListRow";
import type { Requirement } from "./requirements";

export type RequirementListProps = {
  // Not archived, latest change first.
  requirements: Requirement[];
  archived: Requirement[];
};

function RequirementCards({ requirements }: { requirements: Requirement[] }) {
  const templates = readTicketUrlTemplates();

  return (
    <CardList>
      {requirements.map((requirement) => (
        <CardListItem key={requirement.id}>
          <RequirementListRow
            requirement={requirement}
            main={
              <RequirementCell
                requirement={requirement}
                templates={templates}
                size="default"
                href={`/ticket-forge/${requirement.id}`}
                isListRow
              />
            }
          />
        </CardListItem>
      ))}
    </CardList>
  );
}

function ToDoSection({ toDo }: { toDo: Requirement[] }) {
  return (
    <ListSection heading="To do" count={toDo.length} isCountPrimary={toDo.length > 0}>
      {toDo.length > 0 ? (
        <ListSectionPanel>
          <RequirementCards requirements={toDo} />
        </ListSectionPanel>
      ) : (
        <EmptyState icon={CircleCheckIcon}>Everything is in Odoo.</EmptyState>
      )}
    </ListSection>
  );
}

// The last days, then the older ones folded with "Archive all N".
function TransferredSections({ transferred, earlier }: { transferred: Requirement[]; earlier: Requirement[] }) {
  return (
    <>
      <ListSection heading="Transferred" count={transferred.length}>
        {transferred.length > 0 ? (
          <ListSectionPanel>
            <RequirementCards requirements={transferred} />
          </ListSectionPanel>
        ) : (
          <EmptyState icon={InboxIcon}>Nothing transferred in the last {RECENT_DAYS} days.</EmptyState>
        )}
      </ListSection>
      {earlier.length > 0 && (
        <ListSection isTight aria-label="Transferred earlier">
          <Collapsible summary="Transferred earlier" count={earlier.length}>
            <InlineBar>
              <span>Older than {RECENT_DAYS} days</span>
              <RequirementArchiveAll ids={earlier.map((requirement) => requirement.id)} />
            </InlineBar>
            <RequirementCards requirements={earlier} />
          </Collapsible>
        </ListSection>
      )}
    </>
  );
}

function ArchivedSection({ archived }: { archived: Requirement[] }) {
  return (
    archived.length > 0 && (
      <ListSection isTight aria-label="Archived">
        <Collapsible summary="Archived" count={archived.length}>
          <RequirementCards requirements={archived} />
        </Collapsible>
      </ListSection>
    )
  );
}

// Start of Ticket Forge: what still has to go to Odoo, what is there, and the archive, filtered
// by tabs. The panels are rendered here on the server; the tabs only switch them.
export function RequirementList({ requirements, archived }: RequirementListProps) {
  if (requirements.length === 0 && archived.length === 0) {
    return (
      <ListSection aria-label="Requirements">
        <EmptyState icon={InboxIcon}>
          No requirements yet. Start with &bdquo;New&ldquo; and paste notes from a meeting or the text of an email.
        </EmptyState>
      </ListSection>
    );
  }

  const { toDo, transferred, transferredEarlier } = groupRequirements(requirements);

  return (
    <Tabs defaultValue="all">
      <Tabs.Toolbar>
        <Tabs.List aria-label="Filter">
          <Tabs.Tab value="all">
            All <Indicator>{requirements.length}</Indicator>
          </Tabs.Tab>
          <Tabs.Tab value="to-do">
            To do <Indicator isPrimary={toDo.length > 0}>{toDo.length}</Indicator>
          </Tabs.Tab>
          <Tabs.Tab value="transferred">
            Transferred <Indicator>{transferred.length + transferredEarlier.length}</Indicator>
          </Tabs.Tab>
        </Tabs.List>
      </Tabs.Toolbar>
      <Tabs.Panel value="all">
        <ToDoSection toDo={toDo} />
        <TransferredSections transferred={transferred} earlier={transferredEarlier} />
        <ArchivedSection archived={archived} />
      </Tabs.Panel>
      <Tabs.Panel value="to-do">
        <ToDoSection toDo={toDo} />
        <ArchivedSection archived={archived} />
      </Tabs.Panel>
      <Tabs.Panel value="transferred">
        <TransferredSections transferred={transferred} earlier={transferredEarlier} />
        <ArchivedSection archived={archived} />
      </Tabs.Panel>
    </Tabs>
  );
}
