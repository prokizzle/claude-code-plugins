import type { FastMCP } from "fastmcp";
import { z } from "zod";
import type { TrelloClient } from "../trello-client.js";

export function addBatchTools(server: FastMCP, client: TrelloClient) {
  server.addTool({
    name: "trello_batch",
    description:
      "Executes multiple Trello API GET requests in a single call. Each URL should be a relative Trello API path (e.g., '/boards/abc123/lists'). Maximum 10 URLs per batch.",
    parameters: z.object({
      urls: z
        .array(z.string())
        .min(1)
        .max(10)
        .describe(
          "Array of relative Trello API paths to fetch (e.g., ['/boards/abc/lists', '/cards/xyz'])",
        ),
    }),
    execute: async (args) => JSON.stringify(await client.batch(args.urls)),
  });
}
