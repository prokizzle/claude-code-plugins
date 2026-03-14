import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addListTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_lists",
    description: "Retrieves all lists in the board.",
    parameters: z.object({}),
    execute: async () => JSON.stringify(await client.getLists()),
  });

  server.addTool({
    name: "trello_add_list",
    description: "Adds a new list to the board.",
    parameters: z.object({
      name: z.string().describe("Name of the list"),
    }),
    execute: async (args) => JSON.stringify(await client.addList(args.name)),
  });

  server.addTool({
    name: "trello_archive_list",
    description: "Archives (closes) the specified list.",
    parameters: z.object({
      listId: z.string().describe("The ID of the list to archive"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.archiveList(args.listId)),
  });

  server.addTool({
    name: "trello_get_recent_activity",
    description:
      "Retrieves the most recent board activity. The 'limit' argument can specify how many to retrieve.",
    parameters: z.object({
      limit: z
        .number()
        .optional()
        .describe("Number of activities to retrieve (default: 10)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getRecentActivity(args.limit)),
  });

  server.addTool({
    name: "trello_update_list",
    description: "Updates a list's name, position, or closed state.",
    parameters: z.object({
      listId: z.string().describe("The ID of the list to update"),
      name: z.string().optional().describe("New name for the list"),
      closed: z.boolean().optional().describe("Set to true to archive, false to unarchive"),
      pos: z.string().optional().describe("Position: 'top', 'bottom', or a positive number"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateList(args.listId, {
          name: args.name,
          closed: args.closed,
          pos: args.pos,
        }),
      ),
  });

  server.addTool({
    name: "trello_move_all_cards",
    description: "Moves all cards from one list to another.",
    parameters: z.object({
      listId: z.string().describe("The ID of the source list"),
      destinationListId: z.string().describe("The ID of the destination list"),
      destinationBoardId: z.string().optional().describe("Board ID if moving to a different board"),
    }),
    execute: async (args) => {
      await client.moveAllCards(args.listId, args.destinationListId, args.destinationBoardId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_archive_all_cards",
    description: "Archives all cards in a list.",
    parameters: z.object({
      listId: z.string().describe("The ID of the list whose cards to archive"),
    }),
    execute: async (args) => {
      await client.archiveAllCardsInList(args.listId);
      return JSON.stringify({ success: true });
    },
  });
}
