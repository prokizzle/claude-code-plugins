import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addCardTools } from "./cards.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addCardTools(server as any, client as any);
});

describe("addCardTools", () => {
  it("registers 18 tools", () => {
    expect(server.tools).toHaveLength(18);
  });

  it("trello_get_cards_by_list", async () => {
    await server.getTool("trello_get_cards_by_list").execute({ listId: "l1" });
    expect(client.getCardsByList).toHaveBeenCalledWith("l1");
  });

  it("trello_get_card", async () => {
    await server.getTool("trello_get_card").execute({ cardId: "c1" });
    expect(client.getCard).toHaveBeenCalledWith("c1");
  });

  it("trello_get_my_cards", async () => {
    await server.getTool("trello_get_my_cards").execute({});
    expect(client.getMyCards).toHaveBeenCalled();
  });

  it("trello_add_card", async () => {
    await server.getTool("trello_add_card").execute({
      listId: "l1",
      name: "Card",
      description: "d",
      dueDate: "2025-01-01",
      labels: ["lb1"],
    });
    expect(client.addCard).toHaveBeenCalledWith({
      listId: "l1",
      name: "Card",
      description: "d",
      dueDate: "2025-01-01",
      labels: ["lb1"],
    });
  });

  it("trello_update_card with all fields", async () => {
    await server.getTool("trello_update_card").execute({
      cardId: "c1",
      name: "New",
      description: "d",
      dueDate: "2025-01-01",
      startDate: "2025-01-01",
      dueComplete: true,
      labels: ["lb1"],
      idMembers: ["m1"],
    });
    expect(client.updateCard).toHaveBeenCalledWith({
      cardId: "c1",
      name: "New",
      description: "d",
      dueDate: "2025-01-01",
      startDate: "2025-01-01",
      dueComplete: true,
      labels: ["lb1"],
      idMembers: ["m1"],
    });
  });

  it("trello_move_card", async () => {
    await server.getTool("trello_move_card").execute({ cardId: "c1", listId: "l2", position: "top" });
    expect(client.moveCard).toHaveBeenCalledWith("c1", "l2", "top");
  });

  it("trello_archive_card", async () => {
    await server.getTool("trello_archive_card").execute({ cardId: "c1" });
    expect(client.archiveCard).toHaveBeenCalledWith("c1");
  });

  it("trello_search_all_boards", async () => {
    await server.getTool("trello_search_all_boards").execute({ query: "test", limit: 5 });
    expect(client.searchAllBoards).toHaveBeenCalledWith("test", 5);
  });

  it("trello_delete_card", async () => {
    const result = await server.getTool("trello_delete_card").execute({ cardId: "c1" });
    expect(client.deleteCard).toHaveBeenCalledWith("c1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_assign_member", async () => {
    await server.getTool("trello_assign_member").execute({ cardId: "c1", memberId: "m1" });
    expect(client.assignMemberToCard).toHaveBeenCalledWith("c1", "m1");
  });

  it("trello_remove_member", async () => {
    await server.getTool("trello_remove_member").execute({ cardId: "c1", memberId: "m1" });
    expect(client.removeMemberFromCard).toHaveBeenCalledWith("c1", "m1");
  });

  it("trello_add_label_to_card", async () => {
    await server.getTool("trello_add_label_to_card").execute({ cardId: "c1", labelId: "lb1" });
    expect(client.addLabelToCard).toHaveBeenCalledWith("c1", "lb1");
  });

  it("trello_remove_label_from_card", async () => {
    const result = await server.getTool("trello_remove_label_from_card").execute({ cardId: "c1", labelId: "lb1" });
    expect(client.removeLabelFromCard).toHaveBeenCalledWith("c1", "lb1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_vote_on_card", async () => {
    const result = await server.getTool("trello_vote_on_card").execute({ cardId: "c1", memberId: "m1" });
    expect(client.voteOnCard).toHaveBeenCalledWith("c1", "m1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_remove_vote", async () => {
    const result = await server.getTool("trello_remove_vote").execute({ cardId: "c1", memberId: "m1" });
    expect(client.removeVoteFromCard).toHaveBeenCalledWith("c1", "m1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_get_card_votes", async () => {
    await server.getTool("trello_get_card_votes").execute({ cardId: "c1" });
    expect(client.getCardMembersVoted).toHaveBeenCalledWith("c1");
  });

  it("trello_get_card_custom_fields", async () => {
    await server.getTool("trello_get_card_custom_fields").execute({ cardId: "c1" });
    expect(client.getCardCustomFieldItems).toHaveBeenCalledWith("c1");
  });

  it("trello_set_card_custom_field", async () => {
    const result = await server.getTool("trello_set_card_custom_field").execute({
      cardId: "c1",
      fieldId: "cf1",
      value: { number: "5" },
    });
    expect(client.setCardCustomFieldValue).toHaveBeenCalledWith("c1", "cf1", { number: "5" });
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
