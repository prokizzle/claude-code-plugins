import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { TrelloClient } from "./trello-client.js";

vi.mock("axios", () => {
  const mockAxios: any = {
    create: vi.fn(() => mockAxios),
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
    },
    isAxiosError: vi.fn(),
  };
  return { default: mockAxios };
});

vi.mock("./rate-limiter.js", () => ({
  createTrelloRateLimiters: () => ({
    waitForAvailable: vi.fn(),
  }),
}));

const mockAxios = axios as any;
let client: TrelloClient;

beforeEach(() => {
  vi.clearAllMocks();
  client = new TrelloClient({
    apiKey: "key",
    token: "tok",
    boardId: "board123",
  });
});

describe("TrelloClient constructor", () => {
  it("creates axios instance with correct config", () => {
    expect(mockAxios.create).toHaveBeenCalledWith({
      baseURL: "https://api.trello.com/1",
      params: { key: "key", token: "tok" },
    });
  });

  it("adds rate limiting interceptor", () => {
    expect(mockAxios.interceptors.request.use).toHaveBeenCalled();
  });

  it("interceptor calls waitForAvailable and returns config", async () => {
    const interceptorFn = mockAxios.interceptors.request.use.mock.calls[0][0];
    const fakeConfig = { url: "/test" };
    const result = await interceptorFn(fakeConfig);
    expect(result).toBe(fakeConfig);
  });
});

describe("handleRequest error handling", () => {
  it("retries on 429", async () => {
    const err429 = { response: { status: 429 } };
    mockAxios.isAxiosError.mockReturnValueOnce(true);
    mockAxios.get
      .mockRejectedValueOnce(err429)
      .mockResolvedValueOnce({ data: "ok" });
    vi.useFakeTimers();
    const p = client.getMyCards();
    await vi.advanceTimersByTimeAsync(1000);
    const result = await p;
    expect(result).toBe("ok");
    vi.useRealTimers();
  });

  it("throws formatted error for non-429 axios errors", async () => {
    const err = { response: { status: 404, data: { message: "Not Found" } }, message: "err" };
    mockAxios.isAxiosError.mockReturnValue(true);
    mockAxios.get.mockRejectedValue(err);
    await expect(client.getMyCards()).rejects.toThrow("Trello API error: Not Found");
  });

  it("throws formatted error with fallback message", async () => {
    const err = { response: { status: 500, data: {} }, message: "Server Error" };
    mockAxios.isAxiosError.mockReturnValue(true);
    mockAxios.get.mockRejectedValue(err);
    await expect(client.getMyCards()).rejects.toThrow("Trello API error: Server Error");
  });

  it("re-throws non-axios errors", async () => {
    mockAxios.isAxiosError.mockReturnValue(false);
    mockAxios.get.mockRejectedValue(new Error("Unknown"));
    await expect(client.getMyCards()).rejects.toThrow("Unknown");
  });
});

// ── Card methods ──

describe("card methods", () => {
  it("getCardsByList", async () => {
    mockAxios.get.mockResolvedValue({ data: [{ id: "c1" }] });
    const result = await client.getCardsByList("list1");
    expect(mockAxios.get).toHaveBeenCalledWith("/lists/list1/cards");
    expect(result).toEqual([{ id: "c1" }]);
  });

  it("getCard", async () => {
    mockAxios.get.mockResolvedValue({ data: { id: "c1" } });
    const result = await client.getCard("c1");
    expect(mockAxios.get).toHaveBeenCalledWith("/cards/c1", {
      params: { members: true, member_fields: "fullName,username" },
    });
    expect(result).toEqual({ id: "c1" });
  });

  it("getMyCards", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getMyCards();
    expect(mockAxios.get).toHaveBeenCalledWith("/members/me/cards");
  });

  it("addCard", async () => {
    mockAxios.post.mockResolvedValue({ data: { id: "new" } });
    await client.addCard({
      listId: "l1",
      name: "Card",
      description: "desc",
      dueDate: "2025-01-01",
      labels: ["lb1"],
    });
    expect(mockAxios.post).toHaveBeenCalledWith("/cards", {
      idList: "l1",
      name: "Card",
      desc: "desc",
      due: "2025-01-01",
      idLabels: ["lb1"],
    });
  });

  it("updateCard sets only provided fields", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateCard({
      cardId: "c1",
      name: "New",
      dueComplete: true,
      startDate: "2025-01-01",
      cover: { color: "blue" },
      idMembers: ["m1"],
    });
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1", {
      name: "New",
      dueComplete: true,
      start: "2025-01-01",
      cover: { color: "blue" },
      idMembers: ["m1"],
    });
  });

  it("updateCard with minimal params sends empty body", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateCard({ cardId: "c1" });
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1", {});
  });

  it("updateCard with description and labels", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateCard({ cardId: "c1", description: "d", dueDate: "2025-06-01", labels: ["l1"] });
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1", {
      desc: "d",
      due: "2025-06-01",
      idLabels: ["l1"],
    });
  });

  it("moveCard without position", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.moveCard("c1", "l2");
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1", { idList: "l2" });
  });

  it("moveCard with position", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.moveCard("c1", "l2", "top");
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1", {
      idList: "l2",
      pos: "top",
    });
  });

  it("archiveCard", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.archiveCard("c1");
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1", { closed: true });
  });

  it("deleteCard", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteCard("c1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/cards/c1");
  });

  it("searchAllBoards with defaults", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.searchAllBoards("test");
    expect(mockAxios.get).toHaveBeenCalledWith("/search", {
      params: { query: "test", modelTypes: "all", boards_limit: 10, cards_limit: 10, organization: true },
    });
  });

  it("searchAllBoards with custom limit", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.searchAllBoards("test", 5);
    expect(mockAxios.get).toHaveBeenCalledWith("/search", {
      params: { query: "test", modelTypes: "all", boards_limit: 5, cards_limit: 5, organization: true },
    });
  });
});

// ── Card member/label/vote ──

describe("card member, label, and vote methods", () => {
  it("assignMemberToCard", async () => {
    mockAxios.post.mockResolvedValue({ data: [] });
    await client.assignMemberToCard("c1", "m1");
    expect(mockAxios.post).toHaveBeenCalledWith("/cards/c1/idMembers", { value: "m1" });
  });

  it("removeMemberFromCard", async () => {
    mockAxios.delete.mockResolvedValue({ data: [] });
    await client.removeMemberFromCard("c1", "m1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/cards/c1/idMembers/m1");
  });

  it("addLabelToCard", async () => {
    mockAxios.post.mockResolvedValue({ data: ["lb1"] });
    await client.addLabelToCard("c1", "lb1");
    expect(mockAxios.post).toHaveBeenCalledWith("/cards/c1/idLabels", { value: "lb1" });
  });

  it("removeLabelFromCard", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.removeLabelFromCard("c1", "lb1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/cards/c1/idLabels/lb1");
  });

  it("getCardMembersVoted", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getCardMembersVoted("c1");
    expect(mockAxios.get).toHaveBeenCalledWith("/cards/c1/membersVoted");
  });

  it("voteOnCard", async () => {
    mockAxios.post.mockResolvedValue({});
    await client.voteOnCard("c1", "m1");
    expect(mockAxios.post).toHaveBeenCalledWith("/cards/c1/membersVoted", { value: "m1" });
  });

  it("removeVoteFromCard", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.removeVoteFromCard("c1", "m1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/cards/c1/membersVoted/m1");
  });
});

// ── List methods ──

describe("list methods", () => {
  it("getLists", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getLists();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123/lists");
  });

  it("getRecentActivity with defaults", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getRecentActivity();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123/actions", { params: { limit: 10 } });
  });

  it("getRecentActivity with custom limit", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getRecentActivity(5);
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123/actions", { params: { limit: 5 } });
  });

  it("addList", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.addList("Backlog");
    expect(mockAxios.post).toHaveBeenCalledWith("/lists", { name: "Backlog", idBoard: "board123" });
  });

  it("archiveList", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.archiveList("l1");
    expect(mockAxios.put).toHaveBeenCalledWith("/lists/l1/closed", { value: true });
  });

  it("updateList", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateList("l1", { name: "Done" });
    expect(mockAxios.put).toHaveBeenCalledWith("/lists/l1", { name: "Done" });
  });

  it("moveAllCards with default board", async () => {
    mockAxios.post.mockResolvedValue({});
    await client.moveAllCards("l1", "l2");
    expect(mockAxios.post).toHaveBeenCalledWith("/lists/l1/moveAllCards", {
      idBoard: "board123",
      idList: "l2",
    });
  });

  it("moveAllCards with custom board", async () => {
    mockAxios.post.mockResolvedValue({});
    await client.moveAllCards("l1", "l2", "otherBoard");
    expect(mockAxios.post).toHaveBeenCalledWith("/lists/l1/moveAllCards", {
      idBoard: "otherBoard",
      idList: "l2",
    });
  });

  it("archiveAllCardsInList", async () => {
    mockAxios.post.mockResolvedValue({});
    await client.archiveAllCardsInList("l1");
    expect(mockAxios.post).toHaveBeenCalledWith("/lists/l1/archiveAllCards");
  });
});

// ── Comment methods ──

describe("comment methods", () => {
  it("addComment", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.addComment("c1", "Hello");
    expect(mockAxios.post).toHaveBeenCalledWith("/cards/c1/actions/comments", { text: "Hello" });
  });

  it("getComments", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getComments("c1");
    expect(mockAxios.get).toHaveBeenCalledWith("/cards/c1/actions", { params: { filter: "commentCard" } });
  });

  it("updateComment", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateComment("a1", "Updated");
    expect(mockAxios.put).toHaveBeenCalledWith("/actions/a1", { text: "Updated" });
  });

  it("deleteComment", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteComment("a1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/actions/a1");
  });
});

// ── Checklist methods ──

describe("checklist methods", () => {
  it("getChecklists", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getChecklists("c1");
    expect(mockAxios.get).toHaveBeenCalledWith("/cards/c1/checklists");
  });

  it("addChecklist", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.addChecklist("c1", "DoD");
    expect(mockAxios.post).toHaveBeenCalledWith("/checklists", { idCard: "c1", name: "DoD" });
  });

  it("addCheckItem", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.addCheckItem("cl1", "Item 1");
    expect(mockAxios.post).toHaveBeenCalledWith("/checklists/cl1/checkItems", { name: "Item 1" });
  });

  it("updateCheckItem", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateCheckItem("c1", "ci1", "complete");
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1/checkItem/ci1", { state: "complete" });
  });

  it("updateChecklist", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateChecklist("cl1", { name: "Renamed" });
    expect(mockAxios.put).toHaveBeenCalledWith("/checklists/cl1", { name: "Renamed" });
  });

  it("deleteChecklist", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteChecklist("cl1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/checklists/cl1");
  });

  it("deleteCheckItem", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteCheckItem("cl1", "ci1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/checklists/cl1/checkItems/ci1");
  });
});

// ── Attachment methods ──

describe("attachment methods", () => {
  it("getCardAttachments", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getCardAttachments("c1");
    expect(mockAxios.get).toHaveBeenCalledWith("/cards/c1/attachments");
  });

  it("addAttachment without name", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.addAttachment("c1", "https://example.com");
    expect(mockAxios.post).toHaveBeenCalledWith("/cards/c1/attachments", {
      url: "https://example.com",
    });
  });

  it("addAttachment with name", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.addAttachment("c1", "https://example.com", "file.pdf");
    expect(mockAxios.post).toHaveBeenCalledWith("/cards/c1/attachments", {
      url: "https://example.com",
      name: "file.pdf",
    });
  });

  it("removeAttachment", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.removeAttachment("c1", "att1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/cards/c1/attachments/att1");
  });
});

// ── Board methods ──

describe("board methods", () => {
  it("getBoardLabels", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getBoardLabels();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123/labels");
  });

  it("getBoardMembers", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getBoardMembers();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123/members");
  });

  it("getBoard with default", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.getBoard();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123");
  });

  it("getBoard with custom id", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.getBoard("other");
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/other");
  });

  it("createBoard", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.createBoard({ name: "New Board", desc: "d", defaultLists: false, idOrganization: "org1" });
    expect(mockAxios.post).toHaveBeenCalledWith("/boards", {
      name: "New Board",
      desc: "d",
      defaultLists: false,
      idOrganization: "org1",
    });
  });

  it("updateBoard", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateBoard("b1", { name: "Renamed" });
    expect(mockAxios.put).toHaveBeenCalledWith("/boards/b1", { name: "Renamed" });
  });

  it("deleteBoard", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteBoard("b1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/boards/b1");
  });

  it("getBoardPrefs with default", async () => {
    mockAxios.get.mockResolvedValue({ data: { prefs: { voting: "members" } } });
    const result = await client.getBoardPrefs();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123", { params: { fields: "prefs" } });
    expect(result).toEqual({ voting: "members" });
  });

  it("getBoardPrefs with custom id", async () => {
    mockAxios.get.mockResolvedValue({ data: { prefs: {} } });
    await client.getBoardPrefs("other");
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/other", { params: { fields: "prefs" } });
  });
});

// ── Label methods ──

describe("label methods", () => {
  it("createLabel with default board", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.createLabel({ name: "Bug", color: "red" });
    expect(mockAxios.post).toHaveBeenCalledWith("/labels", {
      name: "Bug",
      color: "red",
      idBoard: "board123",
    });
  });

  it("createLabel with custom board", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.createLabel({ name: "Bug", color: "red", idBoard: "other" });
    expect(mockAxios.post).toHaveBeenCalledWith("/labels", {
      name: "Bug",
      color: "red",
      idBoard: "other",
    });
  });

  it("updateLabel", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateLabel("lb1", { name: "Feature", color: "green" });
    expect(mockAxios.put).toHaveBeenCalledWith("/labels/lb1", { name: "Feature", color: "green" });
  });

  it("deleteLabel", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteLabel("lb1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/labels/lb1");
  });
});

// ── Member methods ──

describe("member methods", () => {
  it("getMember", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.getMember("me");
    expect(mockAxios.get).toHaveBeenCalledWith("/members/me");
  });

  it("getMemberBoards", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getMemberBoards("m1");
    expect(mockAxios.get).toHaveBeenCalledWith("/members/m1/boards");
  });

  it("getMemberCards", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getMemberCards("m1");
    expect(mockAxios.get).toHaveBeenCalledWith("/members/m1/cards");
  });

  it("addMemberToBoard with default type", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.addMemberToBoard("b1", "m1");
    expect(mockAxios.put).toHaveBeenCalledWith("/boards/b1/members/m1", { type: "normal" });
  });

  it("addMemberToBoard with admin type", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.addMemberToBoard("b1", "m1", "admin");
    expect(mockAxios.put).toHaveBeenCalledWith("/boards/b1/members/m1", { type: "admin" });
  });

  it("removeMemberFromBoard", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.removeMemberFromBoard("b1", "m1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/boards/b1/members/m1");
  });

  it("searchMembers with default limit", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.searchMembers("john");
    expect(mockAxios.get).toHaveBeenCalledWith("/search/members", { params: { query: "john", limit: 8 } });
  });

  it("searchMembers with custom limit", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.searchMembers("john", 3);
    expect(mockAxios.get).toHaveBeenCalledWith("/search/members", { params: { query: "john", limit: 3 } });
  });
});

// ── Custom Field methods ──

describe("custom field methods", () => {
  it("getBoardCustomFields with default board", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getBoardCustomFields();
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/board123/customFields");
  });

  it("getBoardCustomFields with custom board", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getBoardCustomFields("other");
    expect(mockAxios.get).toHaveBeenCalledWith("/boards/other/customFields");
  });

  it("getCustomField", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.getCustomField("cf1");
    expect(mockAxios.get).toHaveBeenCalledWith("/customFields/cf1");
  });

  it("createCustomField with defaults", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.createCustomField({ name: "Points", type: "number" });
    expect(mockAxios.post).toHaveBeenCalledWith("/customFields", {
      idModel: "board123",
      modelType: "board",
      name: "Points",
      type: "number",
      display: { cardFront: true },
      pos: "bottom",
    });
  });

  it("createCustomField with custom options", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.createCustomField({
      name: "Priority",
      type: "list",
      idModel: "other",
      displayCardFront: false,
    });
    expect(mockAxios.post).toHaveBeenCalledWith("/customFields", {
      idModel: "other",
      modelType: "board",
      name: "Priority",
      type: "list",
      display: { cardFront: false },
      pos: "bottom",
    });
  });

  it("updateCustomField", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateCustomField("cf1", { name: "Renamed" });
    expect(mockAxios.put).toHaveBeenCalledWith("/customFields/cf1", { name: "Renamed" });
  });

  it("deleteCustomField", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteCustomField("cf1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/customFields/cf1");
  });

  it("getCardCustomFieldItems", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getCardCustomFieldItems("c1");
    expect(mockAxios.get).toHaveBeenCalledWith("/cards/c1/customFieldItems");
  });

  it("setCardCustomFieldValue", async () => {
    mockAxios.put.mockResolvedValue({});
    await client.setCardCustomFieldValue("c1", "cf1", { number: "5" });
    expect(mockAxios.put).toHaveBeenCalledWith("/cards/c1/customField/cf1/item", {
      value: { number: "5" },
    });
  });
});

// ── Webhook methods ──

describe("webhook methods", () => {
  it("createWebhook", async () => {
    mockAxios.post.mockResolvedValue({ data: {} });
    await client.createWebhook({
      callbackURL: "https://example.com/hook",
      idModel: "b1",
      description: "desc",
      active: true,
    });
    expect(mockAxios.post).toHaveBeenCalledWith("/webhooks", {
      callbackURL: "https://example.com/hook",
      idModel: "b1",
      description: "desc",
      active: true,
    });
  });

  it("getWebhook", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.getWebhook("wh1");
    expect(mockAxios.get).toHaveBeenCalledWith("/webhooks/wh1");
  });

  it("updateWebhook", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.updateWebhook("wh1", { active: false });
    expect(mockAxios.put).toHaveBeenCalledWith("/webhooks/wh1", { active: false });
  });

  it("deleteWebhook", async () => {
    mockAxios.delete.mockResolvedValue({});
    await client.deleteWebhook("wh1");
    expect(mockAxios.delete).toHaveBeenCalledWith("/webhooks/wh1");
  });
});

// ── Organization methods ──

describe("organization methods", () => {
  it("getOrganization", async () => {
    mockAxios.get.mockResolvedValue({ data: {} });
    await client.getOrganization("org1");
    expect(mockAxios.get).toHaveBeenCalledWith("/organizations/org1");
  });

  it("getOrganizationBoards", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getOrganizationBoards("org1");
    expect(mockAxios.get).toHaveBeenCalledWith("/organizations/org1/boards");
  });

  it("getOrganizationMembers", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getOrganizationMembers("org1");
    expect(mockAxios.get).toHaveBeenCalledWith("/organizations/org1/members");
  });
});

// ── Notification methods ──

describe("notification methods", () => {
  it("getMyNotifications with defaults", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getMyNotifications();
    expect(mockAxios.get).toHaveBeenCalledWith("/members/me/notifications", {
      params: { limit: 10, read_filter: "all" },
    });
  });

  it("getMyNotifications with custom params", async () => {
    mockAxios.get.mockResolvedValue({ data: [] });
    await client.getMyNotifications(5, "unread");
    expect(mockAxios.get).toHaveBeenCalledWith("/members/me/notifications", {
      params: { limit: 5, read_filter: "unread" },
    });
  });

  it("markNotificationRead", async () => {
    mockAxios.put.mockResolvedValue({ data: {} });
    await client.markNotificationRead("n1");
    expect(mockAxios.put).toHaveBeenCalledWith("/notifications/n1", { unread: false });
  });

  it("markAllNotificationsRead", async () => {
    mockAxios.post.mockResolvedValue({});
    await client.markAllNotificationsRead();
    expect(mockAxios.post).toHaveBeenCalledWith("/notifications/all/read");
  });
});

// ── Batch ──

describe("batch methods", () => {
  it("batch", async () => {
    mockAxios.get.mockResolvedValue({ data: [{}, {}] });
    const result = await client.batch(["/boards/b1/lists", "/cards/c1"]);
    expect(mockAxios.get).toHaveBeenCalledWith("/batch", {
      params: { urls: "/boards/b1/lists,/cards/c1" },
    });
    expect(result).toEqual([{}, {}]);
  });
});
