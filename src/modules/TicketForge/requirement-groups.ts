// Shared by server and browser: how the overview groups and labels the requirements.
import { hasUntransferredChanges, type Requirement } from "./requirements";

// The state a requirement shows: its status, or a failed transfer, or changes after the transfer.
export type RequirementState = "draft" | "prepared" | "error" | "changed" | "transferred";

export function stateOf(requirement: Requirement): RequirementState {
  if (requirement.transferError) {
    return "error";
  }

  if (requirement.status === "transferred") {
    return hasUntransferredChanges(requirement) ? "changed" : "transferred";
  }

  return requirement.status;
}

// Everything that is not in Odoo as it is here.
export const isToDo = (requirement: Requirement) => stateOf(requirement) !== "transferred";

// "Transferred" lists the last days; older ones go into "Transferred earlier".
export const RECENT_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

export type RequirementGroups = {
  toDo: Requirement[];
  // Transferred within RECENT_DAYS.
  transferred: Requirement[];
  transferredEarlier: Requirement[];
};

// Not archived requirements, latest change first; the groups keep that order.
export function groupRequirements(requirements: Requirement[], now = new Date()): RequirementGroups {
  const isEarlier = (requirement: Requirement) =>
    now.getTime() - Date.parse(requirement.transferredAt ?? requirement.updatedAt) > RECENT_DAYS * DAY_MS;
  const done = requirements.filter((requirement) => !isToDo(requirement));

  return {
    toDo: requirements.filter(isToDo),
    transferred: done.filter((requirement) => !isEarlier(requirement)),
    transferredEarlier: done.filter(isEarlier),
  };
}
