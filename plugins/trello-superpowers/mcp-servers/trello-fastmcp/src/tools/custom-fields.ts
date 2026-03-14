import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addCustomFieldTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_custom_field",
    description: "Retrieves details of a specific custom field.",
    parameters: z.object({
      fieldId: z.string().describe("The ID of the custom field"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getCustomField(args.fieldId)),
  });

  server.addTool({
    name: "trello_create_custom_field",
    description: "Creates a new custom field on the board.",
    parameters: z.object({
      name: z.string().describe("Name of the custom field"),
      type: z
        .enum(["checkbox", "date", "list", "number", "text"])
        .describe("Type of the custom field"),
      idModel: z
        .string()
        .optional()
        .describe("Board ID (defaults to configured board)"),
      displayCardFront: z
        .boolean()
        .optional()
        .describe("Whether to display on card front (default: true)"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.createCustomField({
          name: args.name,
          type: args.type,
          idModel: args.idModel,
          displayCardFront: args.displayCardFront,
        }),
      ),
  });

  server.addTool({
    name: "trello_update_custom_field",
    description: "Updates a custom field's name.",
    parameters: z.object({
      fieldId: z.string().describe("The ID of the custom field to update"),
      name: z.string().optional().describe("New name for the custom field"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateCustomField(args.fieldId, { name: args.name }),
      ),
  });

  server.addTool({
    name: "trello_delete_custom_field",
    description:
      "Permanently deletes a custom field and all its values from the board.",
    parameters: z.object({
      fieldId: z.string().describe("The ID of the custom field to delete"),
    }),
    execute: async (args) => {
      await client.deleteCustomField(args.fieldId);
      return JSON.stringify({ success: true });
    },
  });
}
