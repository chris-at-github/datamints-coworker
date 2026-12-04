import Link from "next/link";
import { BackLink } from "@/components/BackLink/BackLink";
import { DetailHeader } from "@/components/DetailHeader/DetailHeader";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Section } from "@/components/Section/Section";
import { Ticket } from "@/components/Ticket/Ticket";

// Shown inside the Ticket Forge layout when a page calls notFound().
export default function TicketForgeNotFound() {
  return (
    <>
      <DetailHeader
        back={<BackLink href="/ticket-forge">Back to the list</BackLink>}
        ticket={<Ticket title="Requirement not found" titleAs="h1" size="large" />}
      />
      <Section isTight aria-label="Requirement not found">
        <EmptyState>
          It may have been deleted. <Link href="/ticket-forge">Go to the list of requirements</Link>
        </EmptyState>
      </Section>
    </>
  );
}
