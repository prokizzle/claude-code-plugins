import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addWebhookTools } from "./webhooks.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addWebhookTools(server as any, client as any);
});

describe("addWebhookTools", () => {
  it("registers 4 tools", () => {
    expect(server.tools).toHaveLength(4);
  });

  it("trello_create_webhook", async () => {
    await server.getTool("trello_create_webhook").execute({
      callbackURL: "https://example.com/hook",
      idModel: "b1",
      description: "desc",
      active: true,
    });
    expect(client.createWebhook).toHaveBeenCalledWith({
      callbackURL: "https://example.com/hook",
      idModel: "b1",
      description: "desc",
      active: true,
    });
  });

  it("trello_get_webhook", async () => {
    await server.getTool("trello_get_webhook").execute({ webhookId: "wh1" });
    expect(client.getWebhook).toHaveBeenCalledWith("wh1");
  });

  it("trello_update_webhook", async () => {
    await server.getTool("trello_update_webhook").execute({
      webhookId: "wh1",
      active: false,
      callbackURL: "https://new.com",
      idModel: "b2",
      description: "new desc",
    });
    expect(client.updateWebhook).toHaveBeenCalledWith("wh1", {
      active: false,
      callbackURL: "https://new.com",
      idModel: "b2",
      description: "new desc",
    });
  });

  it("trello_delete_webhook", async () => {
    const result = await server.getTool("trello_delete_webhook").execute({ webhookId: "wh1" });
    expect(client.deleteWebhook).toHaveBeenCalledWith("wh1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
