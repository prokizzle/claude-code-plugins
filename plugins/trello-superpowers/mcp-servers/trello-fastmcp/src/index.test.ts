import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock all dependencies before importing
vi.mock("fastmcp", () => ({
  FastMCP: vi.fn().mockImplementation(() => ({
    addTool: vi.fn(),
    start: vi.fn(),
  })),
}));

vi.mock("./trello-client.js", () => ({
  TrelloClient: vi.fn(),
}));

vi.mock("./tools/index.js", () => ({
  addBoardTools: vi.fn(),
  addCardTools: vi.fn(),
  addListTools: vi.fn(),
  addCommentTools: vi.fn(),
  addChecklistTools: vi.fn(),
  addAttachmentTools: vi.fn(),
  addLabelTools: vi.fn(),
  addMemberTools: vi.fn(),
  addCustomFieldTools: vi.fn(),
  addWebhookTools: vi.fn(),
  addOrganizationTools: vi.fn(),
  addNotificationTools: vi.fn(),
  addBatchTools: vi.fn(),
}));

describe("index.ts entry point", () => {
  const originalEnv = process.env;
  const originalExit = process.exit;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    process.exit = vi.fn() as any;
  });

  afterEach(() => {
    process.env = originalEnv;
    process.exit = originalExit;
  });

  it("exits with code 1 when env vars are missing", async () => {
    delete process.env.TRELLO_API_KEY;
    delete process.env.TRELLO_TOKEN;
    delete process.env.TRELLO_BOARD_ID;
    await import("./index.js");
    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it("starts server when env vars are set", async () => {
    process.env.TRELLO_API_KEY = "key";
    process.env.TRELLO_TOKEN = "tok";
    process.env.TRELLO_BOARD_ID = "board123";

    const mod = await import("./index.js");
    const { FastMCP } = await import("fastmcp");
    const { TrelloClient } = await import("./trello-client.js");
    const tools = await import("./tools/index.js");

    expect(TrelloClient).toHaveBeenCalledWith({
      apiKey: "key",
      token: "tok",
      boardId: "board123",
    });
    expect(FastMCP).toHaveBeenCalledWith({
      name: "Trello MCP Server",
      version: "2.0.0",
    });
    expect(tools.addBoardTools).toHaveBeenCalled();
    expect(tools.addCardTools).toHaveBeenCalled();
    expect(tools.addListTools).toHaveBeenCalled();
    expect(tools.addCommentTools).toHaveBeenCalled();
    expect(tools.addChecklistTools).toHaveBeenCalled();
    expect(tools.addAttachmentTools).toHaveBeenCalled();
    expect(tools.addLabelTools).toHaveBeenCalled();
    expect(tools.addMemberTools).toHaveBeenCalled();
    expect(tools.addCustomFieldTools).toHaveBeenCalled();
    expect(tools.addWebhookTools).toHaveBeenCalled();
    expect(tools.addOrganizationTools).toHaveBeenCalled();
    expect(tools.addNotificationTools).toHaveBeenCalled();
    expect(tools.addBatchTools).toHaveBeenCalled();
  });
});
