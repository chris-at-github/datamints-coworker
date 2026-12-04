import { Live } from "@/components/Live/Live";
import type { TicketAccess } from "./access";
import { Time } from "@/components/Time/Time";
import { isLive } from "./access-groups";

// The activity line of a release in the overview, e.g. "Last call 4 min ago · granted 2 h ago".
export function AccessActivity({ access }: { access: TicketAccess }) {
  if (access.status === "pending") {
    const hasLaterCall = access.lastActivityAt !== null && access.lastActivityAt !== access.requestedAt;

    return (
      <>
        Requested <Time isoString={access.requestedAt} format="relative" />
        {hasLaterCall && (
          <>
            {" "}
            · last call <Time isoString={access.lastActivityAt!} format="relative" />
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
            Last call <Time isoString={access.lastActivityAt} format="relative" />
          </>
        ) : (
          "No calls yet"
        )}
        {access.grantedAt && (
          <>
            {" "}
            · granted <Time isoString={access.grantedAt} format="relative" />
          </>
        )}
      </>
    );
  }

  // Revoked: a request revoked before it was granted counts as rejected.
  const closedAt = access.revokedAt ?? access.requestedAt;

  return (
    <>
      {access.grantedAt ? "Revoked" : "Rejected"} <Time isoString={closedAt} format="relative" /> ·{" "}
      {access.grantedAt ? (
        <>
          granted <Time isoString={access.grantedAt} format="day" />
        </>
      ) : (
        <>
          requested <Time isoString={access.requestedAt} format="day" />
        </>
      )}
    </>
  );
}
