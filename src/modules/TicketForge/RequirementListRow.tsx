"use client";

import { ArchiveIcon, ArchiveRestoreIcon, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { ListRow } from "@/components/ListRow/ListRow";
import { useToast } from "@/components/Toast/Toast";
import { prepareRequirement } from "./api";
import { getDisplayTitle, type Requirement } from "./requirements";
import { useRequirementArchive } from "./useRequirementArchive";

export type RequirementListRowProps = {
  requirement: Requirement;
  // The ticket cell, rendered on the server.
  main: ReactNode;
};

// One requirement in a card list: ticket cell, archive or restore, a failed transfer below.
export function RequirementListRow({ requirement, main }: RequirementListRowProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { archive, restore } = useRequirementArchive();
  const [isBusy, setIsBusy] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState("");
  const title = getDisplayTitle(requirement);

  async function setArchived(archived: boolean) {
    setIsBusy(true);
    setError("");

    const isDone = archived
      ? (await archive([requirement.id], () => `„${title}“ archived`)).length === 0
      : await restore(requirement.id, title);

    if (!isDone) {
      setError(archived ? `„${title}“ could not be archived.` : `„${title}“ could not be restored.`);
    }

    setIsBusy(false);
  }

  // Runs the AI from the list, like "Prepare with AI" on the detail page.
  async function prepare() {
    setIsPreparing(true);
    setError("");

    try {
      await prepareRequirement(requirement.id);
      showToast({ title: "Requirement prepared" });
      router.refresh();
    } catch (prepareError) {
      console.error(prepareError);
      setError(prepareError instanceof Error ? prepareError.message : "The AI request failed.");
    } finally {
      setIsPreparing(false);
    }
  }

  return (
    <ListRow
      main={main}
      actions={
        requirement.archived ? (
          <Button size="small" icon={ArchiveRestoreIcon} isLoading={isBusy} onClick={() => void setArchived(false)}>
            Restore
          </Button>
        ) : (
          <>
            {requirement.status === "draft" && !requirement.transferError && (
              <Button size="small" icon={SparklesIcon} isLoading={isPreparing} disabled={isBusy} onClick={() => void prepare()}>
                Prepare
              </Button>
            )}
            <Button.Icon
              size="small"
              icon={ArchiveIcon}
              isLoading={isBusy}
              disabled={isPreparing}
              onClick={() => void setArchived(true)}
              aria-label={`Archive ${title}`}
              data-tooltip="Archive"
              data-tooltip-align="end"
            />
          </>
        )
      }
      full={[
        requirement.transferError && <Alert variant="error">Transfer failed: {requirement.transferError}</Alert>,
        error && <Alert variant="error">{error}</Alert>,
      ]}
    />
  );
}
