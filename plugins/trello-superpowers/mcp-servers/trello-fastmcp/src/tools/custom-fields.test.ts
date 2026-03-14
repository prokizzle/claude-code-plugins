import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addCustomFieldTools } from "./custom-fields.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addCustomFieldTools(server as any, client as any);
});

describe("addCustomFieldTools", () => {
  it("registers 4 tools", () => {
    expect(server.tools).toHaveLength(4);
  });

  it("trello_get_custom_field", async () => {
    await server.getTool("trello_get_custom_field").execute({ fieldId: "cf1" });
    expect(client.getCustomField).toHaveBeenCalledWith("cf1");
  });

  it("trello_create_custom_field", async () => {
    await server.getTool("trello_create_custom_field").execute({
      name: "Points",
      type: "number",
      idModel: "b1",
      displayCardFront: false,
    });
    expect(client.createCustomField).toHaveBeenCalledWith({
      name: "Points",
      type: "number",
      idModel: "b1",
      displayCardFront: false,
    });
  });

  it("trello_update_custom_field", async () => {
    await server.getTool("trello_update_custom_field").execute({
      fieldId: "cf1",
      name: "Renamed",
    });
    expect(client.updateCustomField).toHaveBeenCalledWith("cf1", { name: "Renamed" });
  });

  it("trello_delete_custom_field", async () => {
    const result = await server.getTool("trello_delete_custom_field").execute({ fieldId: "cf1" });
    expect(client.deleteCustomField).toHaveBeenCalledWith("cf1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
