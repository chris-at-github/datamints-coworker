import { BackLink } from "@/components/BackLink/BackLink";
import { DetailHeader } from "@/components/DetailHeader/DetailHeader";
import { EmptyState } from "@/components/EmptyState/EmptyState";

// Shown inside the Ticket Access layout when a page calls notFound().
export default function TicketAccessNotFound() {
  return (
    <DetailHeader
      back={<BackLink href="/ticket-access">Back to the list</BackLink>}
      ticket={<EmptyState>This release does not exist.</EmptyState>}
    />
  );
}
