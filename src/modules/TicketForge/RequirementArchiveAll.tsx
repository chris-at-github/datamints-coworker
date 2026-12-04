"use client";

import { ArchiveIcon } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { useRequirementArchive } from "./useRequirementArchive";

export type RequirementArchiveAllProps = {
  ids: string[];
};

// "Archive all N" for the requirements transferred earlier.
export function RequirementArchiveAll({ ids }: RequirementArchiveAllProps) {
  const { archive } = useRequirementArchive();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  async function archiveAll() {
    setIsBusy(true);
    setError("");

    const failed = await archive(ids, (count) => `${count} requirement${count === 1 ? "" : "s"} archived`);

    if (failed.length > 0) {
      setError(`${failed.length} of ${ids.length} requirements could not be archived.`);
    }

    setIsBusy(false);
  }

  return (
    <>
      <Button size="small" icon={ArchiveIcon} isLoading={isBusy} onClick={() => void archiveAll()}>
        Archive all {ids.length}
      </Button>
      {error && <Alert variant="error">{error}</Alert>}
    </>
  );
}
