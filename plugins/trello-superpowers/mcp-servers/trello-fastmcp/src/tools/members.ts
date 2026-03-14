import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addMemberTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_member",
    description:
      "Retrieves profile details for a member by ID or username.",
    parameters: z.object({
      memberId: z
        .string()
        .describe("Member ID or username (use 'me' for current user)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getMember(args.memberId)),
  });

  server.addTool({
    name: "trello_get_member_boards",
    description: "Retrieves all boards a member belongs to.",
    parameters: z.object({
      memberId: z
        .string()
        .describe("Member ID or username (use 'me' for current user)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getMemberBoards(args.memberId)),
  });

  server.addTool({
    name: "trello_get_member_cards",
    description: "Retrieves all cards assigned to a member.",
    parameters: z.object({
      memberId: z
        .string()
        .describe("Member ID or username (use 'me' for current user)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getMemberCards(args.memberId)),
  });

  server.addTool({
    name: "trello_search_members",
    description: "Searches for members by name or username.",
    parameters: z.object({
      query: z.string().describe("Search query (name or username)"),
      limit: z
        .number()
        .optional()
        .describe("Maximum results to return (default: 8)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.searchMembers(args.query, args.limit)),
  });
}
