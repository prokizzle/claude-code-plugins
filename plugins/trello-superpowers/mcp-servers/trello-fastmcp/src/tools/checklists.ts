import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addChecklistTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_checklists",
    description:
      "Retrieves all checklists and their items for a card. Useful for tracking acceptance criteria completion.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
    }),
    execute: async (args) =>
      JSON.stringify(await client.getChecklists(args.cardId)),
  });

  server.addTool({
    name: "trello_add_checklist",
    description:
      "Adds a checklist to a card, optionally with items. Useful for adding acceptance criteria during refinement.",
    parameters: z.object({
      cardId: z.string().describe("The ID of the card"),
      name: z
        .string()
        .describe(
          "Name of the checklist (e.g., 'Acceptance Criteria', 'Definition of Done')",
        ),
      items: z
        .array(z.string())
        .optional()
        .describe("Optional array of checklist item names to add immediately"),
    }),
    execute: async (args) => {
      const checklist = await client.addChecklist(args.cardId, args.name);
      if (args.items && args.items.length > 0) {
        for (const item of args.items) {
          await client.addCheckItem(checklist.id, item);
        }
        const updated = await client.getChecklists(args.cardId);
        return JSON.stringify(updated);
      }
      return JSON.stringify(checklist);
    },
  });

  server.addTool({
    name: "trello_update_check_item",
    description: "Marks a checklist item as complete or incomplete.",
    parameters: z.object({
      cardId: z
        .string()
        .describe("The ID of the card containing the checklist"),
      checkItemId: z.string().describe("The ID of the checklist item"),
      state: z
        .enum(["complete", "incomplete"])
        .describe("New state: 'complete' or 'incomplete'"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateCheckItem(
          args.cardId,
          args.checkItemId,
          args.state,
        ),
      ),
  });

  server.addTool({
    name: "trello_update_checklist",
    description: "Updates a checklist's name or position.",
    parameters: z.object({
      checklistId: z.string().describe("The ID of the checklist"),
      name: z.string().optional().describe("New name for the checklist"),
      pos: z.string().optional().describe("New position: 'top', 'bottom', or a number"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.updateChecklist(args.checklistId, {
          name: args.name,
          pos: args.pos,
        }),
      ),
  });

  server.addTool({
    name: "trello_delete_checklist",
    description: "Permanently deletes a checklist from a card.",
    parameters: z.object({
      checklistId: z.string().describe("The ID of the checklist to delete"),
    }),
    execute: async (args) => {
      await client.deleteChecklist(args.checklistId);
      return JSON.stringify({ success: true });
    },
  });

  server.addTool({
    name: "trello_delete_check_item",
    description: "Deletes a single item from a checklist.",
    parameters: z.object({
      checklistId: z.string().describe("The ID of the checklist"),
      checkItemId: z.string().describe("The ID of the checklist item to delete"),
    }),
    execute: async (args) => {
      await client.deleteCheckItem(args.checklistId, args.checkItemId);
      return JSON.stringify({ success: true });
    },
  });
}
