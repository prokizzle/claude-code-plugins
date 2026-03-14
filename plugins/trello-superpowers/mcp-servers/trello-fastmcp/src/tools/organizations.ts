import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addOrganizationTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_organization",
    description:
      "Retrieves details of a Trello organization (workspace) by ID or name.",
    parameters: z.object({
      orgId: z
        .string()
        .describe("The ID or name of the organization"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getOrganization(args.orgId)),
  });

  server.addTool({
    name: "trello_get_organization_boards",
    description: "Retrieves all boards in an organization.",
    parameters: z.object({
      orgId: z
        .string()
        .describe("The ID or name of the organization"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getOrganizationBoards(args.orgId)),
  });

  server.addTool({
    name: "trello_get_organization_members",
    description: "Retrieves all members of an organization.",
    parameters: z.object({
      orgId: z
        .string()
        .describe("The ID or name of the organization"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getOrganizationMembers(args.orgId)),
  });
}
