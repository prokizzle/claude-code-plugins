import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addCardTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_cards_by_list",
    description:
      "Retrieves a list of cards contained in the specified list ID.",
    parameters: z.object({
      listId: z.string().describe("Trello list ID"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getCardsByList(args.listId)),
  });

  server.addTool({
    name: "trello_get_card",
    description:
      "Retrieves full details of a single card including members.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card to retrieve"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getCard(args.cardId)),
  });

  server.addTool({
    name: "trello_get_my_cards",
    description: "Retrieves all cards related to your account.",
    parameters: z.object({}),
    execute: async () => JSON.stringify(await client.getMyCards()),
  });

  server.addTool({
    name: "trello_add_card",
    description: "Adds a card to the specified list.",
    parameters: z.object({
      listId: z.string().describe("The ID of the list to add to"),
      name: z.string().describe("The title of the card"),
      description: z
        .string()
        .optional()
        .describe("Details of the card (optional)"),
      dueDate: z
        .string()
        .optional()
        .describe(
          "Due date (can be specified in ISO8601 format, etc. Optional)",
        ),
      labels: z
        .array(z.string())
        .optional()
        .describe("Array of label IDs (optional)"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.addCard({
          listId: args.listId,
          name: args.name,
          description: args.description,
          dueDate: args.dueDate,
          labels: args.labels,
        }),
      ),
  });

  server.addTool({
    name: "trello_update_card",
    description: "Updates the content of a card including name, description, due/start dates, labels, members, and cover.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card to be updated"),
      name: z.string().optional().describe("The title of the card"),
      description: z.string().optional().describe("Details of the card"),
      dueDate: z.string().optional().describe("Due date in ISO8601 format"),
      startDate: z.string().optional().describe("Start date in ISO8601 format"),
      dueComplete: z.boolean().optional().describe("Mark the due date as complete or incomplete"),
      labels: z.array(z.string()).optional().describe("Array of label IDs to set on the card"),
      idMembers: z.array(z.string()).optional().describe("Array of member IDs to set on the card"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateCard({
          cardId: args.cardId,
          name: args.name,
          description: args.description,
          dueDate: args.dueDate,
          startDate: args.startDate,
          dueComplete: args.dueComplete,
          labels: args.labels,
          idMembers: args.idMembers,
        }),
      ),
  });

  server.addTool({
    name: "trello_move_card",
    description: "Moves a card to a different list (column) on the board.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card to move"),
      listId: z.string().describe("The ID of the destination list"),
      position: z
        .string()
        .optional()
        .describe(
          "Position in the destination list: 'top', 'bottom', or a positive number (optional, defaults to bottom)",
        ),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.moveCard(args.cardId, args.listId, args.position),
      ),
  });

  server.addTool({
    name: "trello_archive_card",
    description: "Archives (closes) the specified card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card to archive"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.archiveCard(args.cardId)),
  });

  server.addTool({
    name: "trello_search_all_boards",
    description:
      "Performs a cross-board search across all boards in the workspace (organization) (depending on plan/permissions).",
    parameters: z.object({
      query: z.string().describe("Search keyword"),
      limit: z
        .number()
        .optional()
        .describe("Maximum number of results to retrieve (default: 10)"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.searchAllBoards(args.query, args.limit)),
  });

  server.addTool({
    name: "trello_delete_card",
    description: "Permanently deletes a card. This cannot be undone — use trello_archive_card for reversible removal.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card to permanently delete"),
    }),
    execute: async (args) => {
      await client.deleteCard(args.cardId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_assign_member",
    description: "Assigns a member to a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      memberId: z.string().describe("The ID of the member to assign"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.assignMemberToCard(args.cardId, args.memberId)),
  });

  server.addTool({
    name: "trello_remove_member",
    description: "Removes a member from a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      memberId: z.string().describe("The ID of the member to remove"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.removeMemberFromCard(args.cardId, args.memberId)),
  });

  server.addTool({
    name: "trello_add_label_to_card",
    description: "Adds a label to a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      labelId: z.string().describe("The ID of the label to add"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.addLabelToCard(args.cardId, args.labelId)),
  });

  server.addTool({
    name: "trello_remove_label_from_card",
    description: "Removes a label from a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      labelId: z.string().describe("The ID of the label to remove"),
    }),
    execute: async (args) => {
      await client.removeLabelFromCard(args.cardId, args.labelId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_vote_on_card",
    description: "Votes on a card (adds your member vote).",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      memberId: z.string().describe("The ID of the member voting (use 'me' for current user)"),
    }),
    execute: async (args) => {
      await client.voteOnCard(args.cardId, args.memberId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_remove_vote",
    description: "Removes a vote from a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      memberId: z.string().describe("The ID of the member whose vote to remove"),
    }),
    execute: async (args) => {
      await client.removeVoteFromCard(args.cardId, args.memberId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_get_card_votes",
    description: "Gets all members who have voted on a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getCardMembersVoted(args.cardId)),
  });

  server.addTool({
    name: "trello_get_card_custom_fields",
    description: "Gets all custom field values set on a card.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getCardCustomFieldItems(args.cardId)),
  });

  server.addTool({
    name: "trello_set_card_custom_field",
    description: "Sets a custom field value on a card. Value format depends on field type: {text:'...'} for text, {number:'...'} for number, {checked:'true'} for checkbox, {date:'ISO8601'} for date.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      fieldId: z.string().describe("The ID of the custom field"),
      value: z.record(z.string()).describe("The value to set, as key-value pairs matching the field type"),
    }),
    execute: async (args) => {
      await client.setCardCustomFieldValue(args.cardId, args.fieldId, args.value);
      return JSON.stringify({ success: true });
    },
  });
}
