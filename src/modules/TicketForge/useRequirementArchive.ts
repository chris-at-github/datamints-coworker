"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast/Toast";
import { updateRequirement } from "./api";

// Archives or restores requirements of the list and confirms it with a toast; archiving offers "Undo".
export function useRequirementArchive() {
  const router = useRouter();
  const { showToast } = useToast();

  // Returns the ids that could not be changed.
  async function setArchived(ids: string[], archived: boolean): Promise<string[]> {
    const results = await Promise.allSettled(ids.map((id) => updateRequirement(id, { archived })));
    const failed = ids.filter((_, index) => results[index].status === "rejected");

    results.forEach((result) => result.status === "rejected" && console.error(result.reason));
    router.refresh();

    return failed;
  }

  async function undo(ids: string[]) {
    if ((await setArchived(ids, false)).length > 0) {
      showToast({ type: "error", title: "The archiving could not be undone." });
    }
  }

  // Archives and shows the toast with "Undo" for the archived ones.
  async function archive(ids: string[], title: (count: number) => string): Promise<string[]> {
    const failed = await setArchived(ids, true);
    const archived = ids.filter((id) => !failed.includes(id));

    if (archived.length > 0) {
      showToast({ title: title(archived.length), action: { children: "Undo", onClick: () => void undo(archived) } });
    }

    return failed;
  }

  async function restore(id: string, title: string): Promise<boolean> {
    const isRestored = (await setArchived([id], false)).length === 0;

    if (isRestored) {
      showToast({ title: `„${title}“ restored` });
    }

    return isRestored;
  }

  return { archive, restore };
}
