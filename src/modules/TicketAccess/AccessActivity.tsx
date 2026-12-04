import { Live } from "@/components/Live/Live";
import type { TicketAccess } from "./access";
import { AccessTime } from "./AccessTime";
import { isLive } from "./access-groups";

// The activity line of a release in the overview, e.g. "Last call 4 min ago · granted 2 h ago".
export function AccessActivity({ access }: { access: TicketAccess }) {
  if (access.status === "pending") {
    const hasLaterCall = access.lastActivityAt !== null && access.lastActivityAt !== access.requestedAt;

    return (
      <>
        Requested <AccessTime isoString={access.requestedAt} format="relative" />
        {hasLaterCall && (
          <>
            {" "}
            · last call <AccessTime isoString={access.lastActivityAt!} format="relative" />
          </>
        )}
      </>
    );
  }

  if (access.status === "active") {
    return (
      <>
        {isLive(access.lastActivityAt) && <Live />}
        {access.lastActivityAt ? (
          <>
            Last call <AccessTime isoString={access.lastActivityAt} format="relative" />
          </>
        ) : (
          "No calls yet"
        )}
        {access.grantedAt && (
          <>
            {" "}
            · granted <AccessTime isoString={access.grantedAt} format="relative" />
          </>
        )}
      </>
    );
  }

  // Revoked: a request revoked before it was granted counts as rejected.
  const closedAt = access.revokedAt ?? access.requestedAt;

  return (
    <>
      {access.grantedAt ? "Revoked" : "Rejected"} <AccessTime isoString={closedAt} format="relative" /> ·{" "}
      {access.grantedAt ? (
        <>
          granted <AccessTime isoString={access.grantedAt} format="day" />
        </>
      ) : (
        <>
          requested <AccessTime isoString={access.requestedAt} format="day" />
        </>
      )}
    </>
  );
}
