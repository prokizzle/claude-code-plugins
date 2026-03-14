import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addWebhookTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_create_webhook",
    description:
      "Creates a webhook that sends POST requests to a callback URL when a Trello model changes.",
    parameters: z.object({
      callbackURL: z
        .string()
        .describe("The URL to receive webhook POST requests"),
      idModel: z
        .string()
        .describe(
          "The ID of the model to watch (board, list, card, member, etc.)",
        ),
      description: z
        .string()
        .optional()
        .describe("Human-readable description of the webhook"),
      active: z
        .boolean()
        .optional()
        .describe("Whether the webhook is active (default: true)"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.createWebhook({
          callbackURL: args.callbackURL,
          idModel: args.idModel,
          description: args.description,
          active: args.active,
        }),
      ),
  });

  server.addTool({
    name: "trello_get_webhook",
    description: "Retrieves details of a webhook by ID.",
    parameters: z.object({
      webhookId: z.string().describe("The ID of the webhook"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getWebhook(args.webhookId)),
  });

  server.addTool({
    name: "trello_update_webhook",
    description: "Updates a webhook's callback URL, model, description, or active state.",
    parameters: z.object({
      webhookId: z.string().describe("The ID of the webhook to update"),
      callbackURL: z.string().optional().describe("New callback URL"),
      idModel: z.string().optional().describe("New model ID to watch"),
      description: z.string().optional().describe("New description"),
      active: z.boolean().optional().describe("Enable or disable the webhook"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateWebhook(args.webhookId, {
          callbackURL: args.callbackURL,
          idModel: args.idModel,
          description: args.description,
          active: args.active,
        }),
      ),
  });

  server.addTool({
    name: "trello_delete_webhook",
    description: "Permanently deletes a webhook.",
    parameters: z.object({
      webhookId: z.string().describe("The ID of the webhook to delete"),
    }),
    execute: async (args) => {
      await client.deleteWebhook(args.webhookId);
      return JSON.stringify({ success: true });
    },
  });
}
