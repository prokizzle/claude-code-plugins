import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addBoardTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_board",
    description:
      "Retrieves full details of a board including preferences and label names.",
    parameters: z.object({
      boardId: z
        .string()
        .optional()
        .describe(
          "The ID of the board (defaults to the configured TRELLO_BOARD_ID)",
        ),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getBoard(args.boardId)),
  });

  server.addTool({
    name: "trello_create_board",
    description: "Creates a new Trello board.",
    parameters: z.object({
      name: z.string().describe("Name of the board"),
      desc: z.string().optional().describe("Description of the board"),
      defaultLists: z
        .boolean()
        .optional()
        .describe(
          "Whether to create default lists (To Do, Doing, Done). Defaults to true.",
        ),
      idOrganization: z
        .string()
        .optional()
        .describe("Organization/workspace ID to create the board in"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.createBoard({
          name: args.name,
          desc: args.desc,
          defaultLists: args.defaultLists,
          idOrganization: args.idOrganization,
        }),
      ),
  });

  server.addTool({
    name: "trello_update_board",
    description: "Updates a board's name, description, or closed state.",
    parameters: z.object({
      boardId: z.string().describe("The ID of the board to update"),
      name: z.string().optional().describe("New name for the board"),
      desc: z.string().optional().describe("New description for the board"),
      closed: z
        .boolean()
        .optional()
        .describe("Set to true to close/archive the board"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateBoard(args.boardId, {
          name: args.name,
          desc: args.desc,
          closed: args.closed,
        }),
      ),
  });

  server.addTool({
    name: "trello_delete_board",
    description:
      "Permanently deletes a board. This cannot be undone.",
    parameters: z.object({
      boardId: z.string().describe("The ID of the board to permanently delete"),
    }),
    execute: async (args) => {
      await client.deleteBoard(args.boardId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_get_board_labels",
    description:
      "Retrieves all labels defined on the board. Useful for identifying blocked, bug, priority, and other label categories.",
    parameters: z.object({}),
    execute: async () => JSON.stringify(await client.getBoardLabels()),
  });

  server.addTool({
    name: "trello_get_board_members",
    description:
      "Retrieves all members of the board. Useful for understanding team composition and card assignments.",
    parameters: z.object({}),
    execute: async () => JSON.stringify(await client.getBoardMembers()),
  });

  server.addTool({
    name: "trello_get_board_prefs",
    description:
      "Retrieves the board's preferences/settings (permissions, voting, comments, background, etc.).",
    parameters: z.object({
      boardId: z
        .string()
        .optional()
        .describe("Board ID (defaults to configured board)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getBoardPrefs(args.boardId)),
  });

  server.addTool({
    name: "trello_get_board_custom_fields",
    description:
      "Retrieves all custom fields defined on a board.",
    parameters: z.object({
      boardId: z
        .string()
        .optional()
        .describe("Board ID (defaults to configured board)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getBoardCustomFields(args.boardId)),
  });

  server.addTool({
    name: "trello_add_board_member",
    description: "Adds a member to a board with a specified role.",
    parameters: z.object({
      boardId: z.string().describe("The ID of the board"),
      memberId: z.string().describe("The ID of the member to add"),
      type: z
        .enum(["normal", "admin", "observer"])
        .optional()
        .describe("Member role (default: normal)"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.addMemberToBoard(
          args.boardId,
          args.memberId,
          args.type ?? "normal",
        ),
      ),
  });

  server.addTool({
    name: "trello_remove_board_member",
    description: "Removes a member from a board.",
    parameters: z.object({
      boardId: z.string().describe("The ID of the board"),
      memberId: z.string().describe("The ID of the member to remove"),
    }),
    execute: async (args) => {
      await client.removeMemberFromBoard(args.boardId, args.memberId);
      return JSON.stringify({ success: true });
    },
  });
}
