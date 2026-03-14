import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addNotificationTools } from "./notifications.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addNotificationTools(server as any, client as any);
});

describe("addNotificationTools", () => {
  it("registers 3 tools", () => {
    expect(server.tools).toHaveLength(3);
  });

  it("trello_get_notifications", async () => {
    await server.getTool("trello_get_notifications").execute({ limit: 5, readFilter: "unread" });
    expect(client.getMyNotifications).toHaveBeenCalledWith(5, "unread");
  });

  it("trello_mark_notification_read", async () => {
    await server.getTool("trello_mark_notification_read").execute({ notificationId: "n1" });
    expect(client.markNotificationRead).toHaveBeenCalledWith("n1");
  });

  it("trello_mark_all_notifications_read", async () => {
    const result = await server.getTool("trello_mark_all_notifications_read").execute({});
    expect(client.markAllNotificationsRead).toHaveBeenCalled();
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
