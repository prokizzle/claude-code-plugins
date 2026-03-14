import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addAttachmentTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_card_attachments",
    description:
      "Retrieves all attachments on a card, including linked cards. Use this to find sub-cards linked to an epic/parent card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getCardAttachments(args.cardId)),
  });

  server.addTool({
    name: "trello_link_cards",
    description:
      "Links a child card to a parent card by attaching the child card's URL to the parent. Use for epic→sub-card relationships.",
    parameters: z.object({
      parentCardId: z.string().describe("The ID of the parent/epic card"),
      childCardId: z
        .string()
        .describe("The ID of the child/sub-card to link"),
    }),
    execute: async (args) => {
      const childCard = await client.getCard(args.childCardId);
      const response = await client.addAttachment(
        args.parentCardId,
        childCard.url,
        childCard.name,
      );
      return JSON.stringify(response);
    },
  });

  server.addTool({
    name: "trello_create_sub_card",
    description:
      "Creates a new card and links it to a parent card. The child card is created in the specified list and automatically attached to the parent. Use for breaking epics into sub-tasks.",
    parameters: z.object({
      parentCardId: z.string().describe("The ID of the parent/epic card"),
      listId: z
        .string()
        .describe("The ID of the list to create the sub-card in"),
      name: z.string().describe("The title of the sub-card"),
      description: z
        .string()
        .optional()
        .describe("Details of the sub-card (optional)"),
      dueDate: z
        .string()
        .optional()
        .describe("Due date in ISO8601 format (optional)"),
      labels: z
        .array(z.string())
        .optional()
        .describe("Array of label IDs (optional)"),
    }),
    execute: async (args) => {
      const newCard = await client.addCard({
        listId: args.listId,
        name: args.name,
        description: args.description,
        dueDate: args.dueDate,
        labels: args.labels,
      });
      await client.addAttachment(
        args.parentCardId,
        newCard.url,
        newCard.name,
      );
      const parentCard = await client.getCard(args.parentCardId);
      await client.addAttachment(
        newCard.id,
        parentCard.url,
        `Parent: ${parentCard.name}`,
      );
      return JSON.stringify(newCard);
    },
  });

  server.addTool({
    name: "trello_remove_attachment",
    description:
      "Removes an attachment from a card. Can be used to unlink a sub-card from a parent.",
    parameters: z.object({
      cardId: z
        .string()
        .describe("The ID of the card containing the attachment"),
      attachmentId: z.string().describe("The ID of the attachment to remove"),
    }),
    execute: async (args) => {
      await client.removeAttachment(args.cardId, args.attachmentId);
      return JSON.stringify({ success: true });
    },
  });
}
