import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { Section } from "@/components/Section/Section";

export const metadata: Metadata = {
  title: "Prototype",
};

export default function PrototypePage() {
  return (
    <>
      <PageHeader title="Prototype" />
      <Section isTight>
        <ul>
          <li>
            <Link href="/prototype/components">Components</Link>
          </li>
        </ul>
      </Section>
    </>
  );
}
