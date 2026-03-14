import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

const TRELLO_COLORS = [
  "green", "yellow", "orange", "red", "purple",
  "blue", "sky", "lime", "pink", "black",
  "null",
] as const;

export function addLabelTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_create_label",
    description: "Creates a new label on the board.",
    parameters: z.object({
      name: z.string().describe("Display name for the label"),
      color: z
        .enum(TRELLO_COLORS)
        .describe("Color of the label. Use 'null' for no color."),
      idBoard: z
        .string()
        .optional()
        .describe("Board ID (defaults to configured board)"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.createLabel({
          name: args.name,
          color: args.color,
          idBoard: args.idBoard,
        }),
      ),
  });

  server.addTool({
    name: "trello_update_label",
    description: "Updates a label's name or color.",
    parameters: z.object({
      labelId: z.string().describe("The ID of the label to update"),
      name: z.string().optional().describe("New name for the label"),
      color: z
        .enum(TRELLO_COLORS)
        .optional()
        .describe("New color for the label"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateLabel(args.labelId, {
          name: args.name,
          color: args.color,
        }),
      ),
  });

  server.addTool({
    name: "trello_delete_label",
    description: "Permanently deletes a label from the board.",
    parameters: z.object({
      labelId: z.string().describe("The ID of the label to delete"),
    }),
    execute: async (args) => {
      await client.deleteLabel(args.labelId);
      return JSON.stringify({ success: true });
    },
  });
}
