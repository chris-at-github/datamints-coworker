// Server only: answers shared by the tools of all areas of the MCP server.
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

// A link into the app for the answers, e.g. appUrl("/ticket-forge/<id>").
export function appUrl(path: string): string {
  const base = (process.env.COWORKER_APP_URL || "https://datamints-coworker.ddev.site:3000").replace(/\/+$/, "");

  return `${base}${path}`;
}

export function result(value: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

export function failure(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

// Runs a tool and turns a thrown error (e.g. a missing setting) into a tool error.
export async function attempt(action: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await action();
  } catch (error) {
    console.error(error);

    return failure(error instanceof Error ? error.message : "The request failed");
  }
}
