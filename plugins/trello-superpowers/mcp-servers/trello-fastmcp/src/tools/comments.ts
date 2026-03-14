import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addCommentTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_add_comment",
    description:
      "Adds a comment to a card. Useful for standup notes, status updates, and async communication.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card to comment on"),
      text: z.string().describe("The comment text (supports Markdown)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.addComment(args.cardId, args.text)),
  });

  server.addTool({
    name: "trello_get_comments",
    description:
      "Retrieves all comments on a card. Useful for reviewing discussion history and context.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getComments(args.cardId)),
  });

  server.addTool({
    name: "trello_update_comment",
    description: "Updates the text of an existing comment.",
    parameters: z.object({
      actionId: z.string().describe("The ID of the comment action to update"),
      text: z.string().describe("The new comment text"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.updateComment(args.actionId, args.text)),
  });

  server.addTool({
    name: "trello_delete_comment",
    description: "Permanently deletes a comment from a card.",
    parameters: z.object({
      actionId: z.string().describe("The ID of the comment action to delete"),
    }),
    execute: async (args) => {
      await client.deleteComment(args.actionId);
      return JSON.stringify({ success: true });
    },
  });
}
