import Link from "next/link";

// Shown inside the Ticket Access layout when a page calls notFound().
export default function TicketAccessNotFound() {
  return (
    <>
      <p>Release not found.</p>
      <p>
        <Link href="/ticket-access">Go to the list of releases</Link>
      </p>
    </>
  );
}
