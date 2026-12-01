// Server only: the MCP server of the Co-Worker for Claude Code. Every area
// registers its own tools and adds a section to the instructions.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerTicketAccessTools, TICKET_ACCESS_INSTRUCTIONS } from "@/lib/ticket-access-mcp";
import { registerTicketForgeTools, TICKET_FORGE_INSTRUCTIONS } from "@/lib/ticket-forge-mcp";

const INSTRUCTIONS = `The Co-Worker is a local tool of the user with several areas.

## Ticket Forge

${TICKET_FORGE_INSTRUCTIONS}

## Ticket Access

${TICKET_ACCESS_INSTRUCTIONS}`;

// A new server per request: the route is stateless.
export function createCoworkerMcpServer(): McpServer {
  const server = new McpServer({ name: "coworker", version: "1.0.0" }, { instructions: INSTRUCTIONS });

  registerTicketForgeTools(server);
  registerTicketAccessTools(server);

  return server;
}
