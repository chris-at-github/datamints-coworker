import { connection } from "next/server";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { TICKET_FORGE_AREA } from "@/lib/areas";
import { findRequirements } from "@/lib/requirement-repository";
import { RequirementCreateDialog } from "@/modules/TicketForge/RequirementCreateDialog";
import { RequirementList } from "@/modules/TicketForge/RequirementList";

export default async function TicketForgePage() {
  // Renders on every request, so the list is current.
  await connection();

  return (
    <>
      <PageHeader
        title={TICKET_FORGE_AREA.name}
        actions={<RequirementCreateDialog />}
      />
      <RequirementList requirements={await findRequirements(false)} archived={await findRequirements(true)} />
    </>
  );
}
