import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addNotificationTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_get_notifications",
    description:
      "Retrieves your notifications. Can filter by read/unread status.",
    parameters: z.object({
      limit: z
        .number()
        .optional()
        .describe("Maximum number of notifications (default: 10)"),
      readFilter: z
        .enum(["all", "read", "unread"])
        .optional()
        .describe("Filter by read status (default: all)"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.getMyNotifications(args.limit, args.readFilter),
      ),
  });

  server.addTool({
    name: "trello_mark_notification_read",
    description: "Marks a single notification as read.",
    parameters: z.object({
      notificationId: z
        .string()
        .describe("The ID of the notification to mark as read"),
    }),
    execute: async (args) =>
      JSON.stringify(
        await client.markNotificationRead(args.notificationId),
      ),
  });

  server.addTool({
    name: "trello_mark_all_notifications_read",
    description: "Marks all your notifications as read.",
    parameters: z.object({}),
    execute: async () => {
      await client.markAllNotificationsRead();
      return JSON.stringify({ success: true });
    },
  });
}
