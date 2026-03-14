import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addChecklistTools } from "./checklists.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addChecklistTools(server as any, client as any);
});

describe("addChecklistTools", () => {
  it("registers 6 tools", () => {
    expect(server.tools).toHaveLength(6);
  });

  it("trello_get_checklists", async () => {
    await server.getTool("trello_get_checklists").execute({ cardId: "c1" });
    expect(client.getChecklists).toHaveBeenCalledWith("c1");
  });

  it("trello_add_checklist without items", async () => {
    const result = await server.getTool("trello_add_checklist").execute({
      cardId: "c1",
      name: "DoD",
    });
    expect(client.addChecklist).toHaveBeenCalledWith("c1", "DoD");
    expect(client.addCheckItem).not.toHaveBeenCalled();
    expect(JSON.parse(result)).toEqual({ id: "cl1" });
  });

  it("trello_add_checklist with empty items array", async () => {
    await server.getTool("trello_add_checklist").execute({
      cardId: "c1",
      name: "DoD",
      items: [],
    });
    expect(client.addCheckItem).not.toHaveBeenCalled();
  });

  it("trello_add_checklist with items", async () => {
    client.getChecklists.mockResolvedValue([{ id: "cl1", checkItems: [{ name: "A" }, { name: "B" }] }]);
    const result = await server.getTool("trello_add_checklist").execute({
      cardId: "c1",
      name: "DoD",
      items: ["A", "B"],
    });
    expect(client.addChecklist).toHaveBeenCalledWith("c1", "DoD");
    expect(client.addCheckItem).toHaveBeenCalledTimes(2);
    expect(client.addCheckItem).toHaveBeenCalledWith("cl1", "A");
    expect(client.addCheckItem).toHaveBeenCalledWith("cl1", "B");
    expect(client.getChecklists).toHaveBeenCalledWith("c1");
    const parsed = JSON.parse(result);
    expect(parsed).toHaveLength(1);
  });

  it("trello_update_check_item", async () => {
    await server.getTool("trello_update_check_item").execute({
      cardId: "c1",
      checkItemId: "ci1",
      state: "complete",
    });
    expect(client.updateCheckItem).toHaveBeenCalledWith("c1", "ci1", "complete");
  });

  it("trello_update_checklist", async () => {
    await server.getTool("trello_update_checklist").execute({
      checklistId: "cl1",
      name: "Renamed",
      pos: "top",
    });
    expect(client.updateChecklist).toHaveBeenCalledWith("cl1", { name: "Renamed", pos: "top" });
  });

  it("trello_delete_checklist", async () => {
    const result = await server.getTool("trello_delete_checklist").execute({ checklistId: "cl1" });
    expect(client.deleteChecklist).toHaveBeenCalledWith("cl1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });

  it("trello_delete_check_item", async () => {
    const result = await server.getTool("trello_delete_check_item").execute({
      checklistId: "cl1",
      checkItemId: "ci1",
    });
    expect(client.deleteCheckItem).toHaveBeenCalledWith("cl1", "ci1");
    expect(JSON.parse(result)).toEqual({ success: true });
  });
});
