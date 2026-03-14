import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addOrganizationTools } from "./organizations.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addOrganizationTools(server as any, client as any);
});

describe("addOrganizationTools", () => {
  it("registers 3 tools", () => {
    expect(server.tools).toHaveLength(3);
  });

  it("trello_get_organization", async () => {
    await server.getTool("trello_get_organization").execute({ orgId: "org1" });
    expect(client.getOrganization).toHaveBeenCalledWith("org1");
  });

  it("trello_get_organization_boards", async () => {
    await server.getTool("trello_get_organization_boards").execute({ orgId: "org1" });
    expect(client.getOrganizationBoards).toHaveBeenCalledWith("org1");
  });

  it("trello_get_organization_members", async () => {
    await server.getTool("trello_get_organization_members").execute({ orgId: "org1" });
    expect(client.getOrganizationMembers).toHaveBeenCalledWith("org1");
  });
});
