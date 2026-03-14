import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addMemberTools } from "./members.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addMemberTools(server as any, client as any);
});

describe("addMemberTools", () => {
  it("registers 4 tools", () => {
    expect(server.tools).toHaveLength(4);
  });

  it("trello_get_member", async () => {
    await server.getTool("trello_get_member").execute({ memberId: "me" });
    expect(client.getMember).toHaveBeenCalledWith("me");
  });

  it("trello_get_member_boards", async () => {
    await server.getTool("trello_get_member_boards").execute({ memberId: "m1" });
    expect(client.getMemberBoards).toHaveBeenCalledWith("m1");
  });

  it("trello_get_member_cards", async () => {
    await server.getTool("trello_get_member_cards").execute({ memberId: "m1" });
    expect(client.getMemberCards).toHaveBeenCalledWith("m1");
  });

  it("trello_search_members", async () => {
    await server.getTool("trello_search_members").execute({ query: "john", limit: 3 });
    expect(client.searchMembers).toHaveBeenCalledWith("john", 3);
  });
});
