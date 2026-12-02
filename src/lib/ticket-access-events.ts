// Server only: tells the open Co-Worker tabs that Ticket Access data changed,
// e.g. Claude Code requested a release or wrote a draft. The MCP route and the
// SSE route run in the same Node process, so a set of callbacks is enough; it
// does not reach a second server process.
type Listener = () => void;

// Hot reloading re-evaluates this module in development; keeping the set on
// globalThis lets routes compiled before and after a change share it.
const globalForEvents = globalThis as unknown as { ticketAccessListeners?: Set<Listener> };

const listeners = globalForEvents.ticketAccessListeners ?? new Set<Listener>();

globalForEvents.ticketAccessListeners = listeners;

export function emitAccessChanged(): void {
  listeners.forEach((listener) => listener());
}

// Returns the function that removes the listener again.
export function onAccessChanged(listener: Listener): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}
