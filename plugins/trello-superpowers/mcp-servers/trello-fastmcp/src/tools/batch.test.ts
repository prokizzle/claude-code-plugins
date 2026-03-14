import { describe, it, expect, beforeEach } from "vitest";
import { createMockServer, createMockClient } from "../test-helpers.js";
import { addBatchTools } from "./batch.js";

let server: ReturnType<typeof createMockServer>;
let client: ReturnType<typeof createMockClient>;

beforeEach(() => {
  server = createMockServer();
  client = createMockClient();
  addBatchTools(server as any, client as any);
});

describe("addBatchTools", () => {
  it("registers 1 tool", () => {
    expect(server.tools).toHaveLength(1);
  });

  it("trello_batch", async () => {
    await server.getTool("trello_batch").execute({ urls: ["/boards/b1/lists", "/cards/c1"] });
    expect(client.batch).toHaveBeenCalledWith(["/boards/b1/lists", "/cards/c1"]);
  });
});
