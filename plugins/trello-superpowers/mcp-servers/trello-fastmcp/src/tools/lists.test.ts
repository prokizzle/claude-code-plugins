import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addListTools } from "./lists.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addListTools(server as any, client as any);
});

describe("addListTools", () => {
  it("registers 7 tools", () => {
    expect(server.tools).toHaveLength(7);
  });

  it("trello_get_lists", async () => {
    await server.getTool("trello_get_lists").execute({});
    expect(client.getLists).toHaveBeenCalled();
  });

  it("trello_add_list", async () => {
    await server.getTool("trello_add_list").execute({ name: "Backlog" });
    expect(client.addList).toHaveBeenCalledWith("Backlog");
  });

  it("trello_archive_list", async () => {
    await server.getTool("trello_archive_list").execute({ listId: "l1" });
    expect(client.archiveList).toHaveBeenCalledWith("l1");
  });

  it("trello_get_recent_activity", async () => {
    await server.getTool("trello_get_recent_activity").execute({ limit: 5 });
    expect(client.getRecentActivity).toHaveBeenCalledWith(5);
  });

  it("trello_update_list", async () => {
    await server.getTool("trello_update_list").execute({
      listId: "l1",
      name: "Done",
      closed: false,
      pos: "top",
    });
    expect(client.updateList).toHaveBeenCalledWith("l1", {
      name: "Done",
      closed: false,
      pos: "top",
    });
  });

  it("trello_move_all_cards without custom board", async () => {
    const result = await server.getTool("trello_move_all_cards").execute({
      listId: "l1",
      destinationListId: "l2",
    });
    expect(client.moveAllCards).toHaveBeenCalledWith("l1", "l2", undefined);
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_move_all_cards with custom board", async () => {
    await server.getTool("trello_move_all_cards").execute({
      listId: "l1",
      destinationListId: "l2",
      destinationBoardId: "b2",
    });
    expect(client.moveAllCards).toHaveBeenCalledWith("l1", "l2", "b2");
  });

  it("trello_archive_all_cards", async () => {
    const result = await server.getTool("trello_archive_all_cards").execute({ listId: "l1" });
    expect(client.archiveAllCardsInList).toHaveBeenCalledWith("l1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
