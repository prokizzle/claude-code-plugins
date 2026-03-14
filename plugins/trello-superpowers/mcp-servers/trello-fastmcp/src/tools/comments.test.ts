import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addCommentTools } from "./comments.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addCommentTools(server as any, client as any);
});

describe("addCommentTools", () => {
  it("registers 4 tools", () => {
    expect(server.tools).toHaveLength(4);
  });

  it("trello_add_comment", async () => {
    await server.getTool("trello_add_comment").execute({ cardId: "c1", text: "Hello" });
    expect(client.addComment).toHaveBeenCalledWith("c1", "Hello");
  });

  it("trello_get_comments", async () => {
    await server.getTool("trello_get_comments").execute({ cardId: "c1" });
    expect(client.getComments).toHaveBeenCalledWith("c1");
  });

  it("trello_update_comment", async () => {
    await server.getTool("trello_update_comment").execute({ actionId: "a1", text: "Updated" });
    expect(client.updateComment).toHaveBeenCalledWith("a1", "Updated");
  });

  it("trello_delete_comment", async () => {
    const result = await server.getTool("trello_delete_comment").execute({ actionId: "a1" });
    expect(client.deleteComment).toHaveBeenCalledWith("a1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
