import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addAttachmentTools } from "./attachments.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addAttachmentTools(server as any, client as any);
});

describe("addAttachmentTools", () => {
  it("registers 4 tools", () => {
    expect(server.tools).toHaveLength(4);
  });

  it("trello_get_card_attachments", async () => {
    await server.getTool("trello_get_card_attachments").execute({ cardId: "c1" });
    expect(client.getCardAttachments).toHaveBeenCalledWith("c1");
  });

  it("trello_link_cards fetches child card then attaches", async () => {
    client.getCard.mockResolvedValue({ id: "child", url: "https://trello.com/c/child", name: "Child" });
    client.addAttachment.mockResolvedValue({ id: "att1" });
    const result = await server.getTool("trello_link_cards").execute({
      parentCardId: "parent",
      childCardId: "child",
    });
    expect(client.getCard).toHaveBeenCalledWith("child");
    expect(client.addAttachment).toHaveBeenCalledWith("parent", "https://trello.com/c/child", "Child");
    expect(JSON.parse(result)).toEqual({ id: "att1" });
  });

  it("trello_create_sub_card creates card and links bidirectionally", async () => {
    client.addCard.mockResolvedValue({ id: "new", url: "https://trello.com/c/new", name: "Sub" });
    client.getCard.mockResolvedValue({ id: "parent", url: "https://trello.com/c/parent", name: "Epic" });
    const result = await server.getTool("trello_create_sub_card").execute({
      parentCardId: "parent",
      listId: "l1",
      name: "Sub",
      description: "d",
      dueDate: "2025-01-01",
      labels: ["lb1"],
    });
    expect(client.addCard).toHaveBeenCalledWith({
      listId: "l1",
      name: "Sub",
      description: "d",
      dueDate: "2025-01-01",
      labels: ["lb1"],
    });
    // Child attached to parent
    expect(client.addAttachment).toHaveBeenCalledWith("parent", "https://trello.com/c/new", "Sub");
    // Parent attached to child
    expect(client.addAttachment).toHaveBeenCalledWith("new", "https://trello.com/c/parent", "Parent: Epic");
    expect(JSON.parse(result)).toEqual({ id: "new", url: "https://trello.com/c/new", name: "Sub" });
  });

  it("trello_remove_attachment", async () => {
    const result = await server.getTool("trello_remove_attachment").execute({
      cardId: "c1",
      attachmentId: "att1",
    });
    expect(client.removeAttachment).toHaveBeenCalledWith("c1", "att1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
