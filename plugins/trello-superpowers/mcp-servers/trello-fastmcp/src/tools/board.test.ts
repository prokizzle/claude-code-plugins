import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addBoardTools } from "./board.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addBoardTools(server as any, client as any);
});

describe("addBoardTools", () => {
  it("registers 10 tools", () => {
    expect(server.tools).toHaveLength(10);
  });

  it("trello_get_board calls getBoard", async () => {
    const result = await server.getTool("trello_get_board").execute({});
    expect(client.getBoard).toHaveBeenCalledWith(undefined);
    expect(JSON.parse(result)).toEqual({});
  });

  it("trello_get_board with custom boardId", async () => {
    await server.getTool("trello_get_board").execute({ boardId: "b1" });
    expect(client.getBoard).toHaveBeenCalledWith("b1");
  });

  it("trello_create_board", async () => {
    await server.getTool("trello_create_board").execute({
      name: "New",
      desc: "d",
      defaultLists: false,
      idOrganization: "org1",
    });
    expect(client.createBoard).toHaveBeenCalledWith({
      name: "New",
      desc: "d",
      defaultLists: false,
      idOrganization: "org1",
    });
  });

  it("trello_update_board", async () => {
    await server.getTool("trello_update_board").execute({
      boardId: "b1",
      name: "Renamed",
      desc: "d",
      closed: true,
    });
    expect(client.updateBoard).toHaveBeenCalledWith("b1", {
      name: "Renamed",
      desc: "d",
      closed: true,
    });
  });

  it("trello_delete_board", async () => {
    const result = await server.getTool("trello_delete_board").execute({ boardId: "b1" });
    expect(client.deleteBoard).toHaveBeenCalledWith("b1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_get_board_labels", async () => {
    await server.getTool("trello_get_board_labels").execute({});
    expect(client.getBoardLabels).toHaveBeenCalled();
  });

  it("trello_get_board_members", async () => {
    await server.getTool("trello_get_board_members").execute({});
    expect(client.getBoardMembers).toHaveBeenCalled();
  });

  it("trello_get_board_prefs", async () => {
    await server.getTool("trello_get_board_prefs").execute({});
    expect(client.getBoardPrefs).toHaveBeenCalledWith(undefined);
  });

  it("trello_get_board_custom_fields", async () => {
    await server.getTool("trello_get_board_custom_fields").execute({});
    expect(client.getBoardCustomFields).toHaveBeenCalledWith(undefined);
  });

  it("trello_add_board_member with default type", async () => {
    await server.getTool("trello_add_board_member").execute({
      boardId: "b1",
      memberId: "m1",
    });
    expect(client.addMemberToBoard).toHaveBeenCalledWith("b1", "m1", "normal");
  });

  it("trello_add_board_member with admin type", async () => {
    await server.getTool("trello_add_board_member").execute({
      boardId: "b1",
      memberId: "m1",
      type: "admin",
    });
    expect(client.addMemberToBoard).toHaveBeenCalledWith("b1", "m1", "admin");
  });

  it("trello_remove_board_member", async () => {
    const result = await server.getTool("trello_remove_board_member").execute({
      boardId: "b1",
      memberId: "m1",
    });
    expect(client.removeMemberFromBoard).toHaveBeenCalledWith("b1", "m1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
