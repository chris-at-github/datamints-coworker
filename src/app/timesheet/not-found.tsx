import Link from "next/link";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { Section } from "@/components/Section/Section";

// Shown inside the timesheet layout when a page calls notFound().
export default function TimesheetNotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Section isTight aria-label="Page not found">
        <EmptyState>
          It may have been deleted. <Link href="/timesheet">Go to the latest page</Link>
        </EmptyState>
      </Section>
    </>
  );
}
