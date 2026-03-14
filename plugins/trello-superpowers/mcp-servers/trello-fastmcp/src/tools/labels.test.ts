import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addLabelTools } from "./labels.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addLabelTools(server as any, client as any);
});

describe("addLabelTools", () => {
  it("registers 3 tools", () => {
    expect(server.tools).toHaveLength(3);
  });

  it("trello_create_label", async () => {
    await server.getTool("trello_create_label").execute({
      name: "Bug",
      color: "red",
      idBoard: "b1",
    });
    expect(client.createLabel).toHaveBeenCalledWith({
      name: "Bug",
      color: "red",
      idBoard: "b1",
    });
  });

  it("trello_update_label", async () => {
    await server.getTool("trello_update_label").execute({
      labelId: "lb1",
      name: "Feature",
      color: "green",
    });
    expect(client.updateLabel).toHaveBeenCalledWith("lb1", {
      name: "Feature",
      color: "green",
    });
  });

  it("trello_delete_label", async () => {
    const result = await server.getTool("trello_delete_label").execute({ labelId: "lb1" });
    expect(client.deleteLabel).toHaveBeenCalledWith("lb1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
