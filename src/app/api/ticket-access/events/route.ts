import { onAccessChanged } from "@/lib/ticket-access-events";

// Proxies like the DDEV router close a connection that stays silent too long.
const HEARTBEAT_INTERVAL = 25_000;

const encoder = new TextEncoder();

// Server-Sent Events: a "change" event whenever Ticket Access data changes,
// with no data; the sidebar then reads /api/ticket-access/pending once. The
// stream stays open until the tab closes; the browser reconnects by itself.
export function GET(request: Request) {
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));
      const removeListener = onAccessChanged(() => send("event: change\ndata: \n\n"));
      // Lines starting with a colon are comments, which EventSource ignores.
      const heartbeat = setInterval(() => send(": heartbeat\n\n"), HEARTBEAT_INTERVAL);

      // Next.js sends the headers only with the first chunk; without it the
      // browser would not see the connection as open until the first event.
      send(": connected\n\n");

      cleanup = () => {
        removeListener();
        clearInterval(heartbeat);
      };

      request.signal.addEventListener("abort", () => {
        cleanup();

        try {
          controller.close();
        } catch {
          // Already closed, because the stream was cancelled first.
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
