import { vi } from "vitest";

export interface CapturedTool {
  name: string;
  description: string;
  parameters: unknown;
  execute: (args: any) => Promise<string>;
}

export function createMockServer() {
  const tools: CapturedTool[] = [];
  return {
    addTool: vi.fn((tool: CapturedTool) => tools.push(tool)),
    tools,
    getTool(name: string): CapturedTool {
      const tool = tools.find((t) => t.name === name);
      if (!tool) throw new Error(`Tool "${name}" not found. Available: ${tools.map((t) => t.name).join(", ")}`);
      return tool;
    },
  };
}

export function createMockClient() {
  return {
    // Cards
    getCardsByList: vi.fn().mockResolvedValue([]),
    getCard: vi.fn().mockResolvedValue({ id: "c1", url: "https://trello.com/c/c1", name: "Card 1" }),
    getMyCards: vi.fn().mockResolvedValue([]),
    addCard: vi.fn().mockResolvedValue({ id: "new", url: "https://trello.com/c/new", name: "New Card" }),
    updateCard: vi.fn().mockResolvedValue({}),
    moveCard: vi.fn().mockResolvedValue({}),
    archiveCard: vi.fn().mockResolvedValue({}),
    deleteCard: vi.fn().mockResolvedValue(undefined),
    searchAllBoards: vi.fn().mockResolvedValue({}),
    assignMemberToCard: vi.fn().mockResolvedValue([]),
    removeMemberFromCard: vi.fn().mockResolvedValue([]),
    addLabelToCard: vi.fn().mockResolvedValue([]),
    removeLabelFromCard: vi.fn().mockResolvedValue(undefined),
    getCardMembersVoted: vi.fn().mockResolvedValue([]),
    voteOnCard: vi.fn().mockResolvedValue(undefined),
    removeVoteFromCard: vi.fn().mockResolvedValue(undefined),
    getCardCustomFieldItems: vi.fn().mockResolvedValue([]),
    setCardCustomFieldValue: vi.fn().mockResolvedValue(undefined),

    // Lists
    getLists: vi.fn().mockResolvedValue([]),
    addList: vi.fn().mockResolvedValue({}),
    archiveList: vi.fn().mockResolvedValue({}),
    getRecentActivity: vi.fn().mockResolvedValue([]),
    updateList: vi.fn().mockResolvedValue({}),
    moveAllCards: vi.fn().mockResolvedValue(undefined),
    archiveAllCardsInList: vi.fn().mockResolvedValue(undefined),

    // Comments
    addComment: vi.fn().mockResolvedValue({}),
    getComments: vi.fn().mockResolvedValue([]),
    updateComment: vi.fn().mockResolvedValue({}),
    deleteComment: vi.fn().mockResolvedValue(undefined),

    // Checklists
    getChecklists: vi.fn().mockResolvedValue([]),
    addChecklist: vi.fn().mockResolvedValue({ id: "cl1" }),
    addCheckItem: vi.fn().mockResolvedValue({}),
    updateCheckItem: vi.fn().mockResolvedValue({}),
    updateChecklist: vi.fn().mockResolvedValue({}),
    deleteChecklist: vi.fn().mockResolvedValue(undefined),
    deleteCheckItem: vi.fn().mockResolvedValue(undefined),

    // Attachments
    getCardAttachments: vi.fn().mockResolvedValue([]),
    addAttachment: vi.fn().mockResolvedValue({}),
    removeAttachment: vi.fn().mockResolvedValue(undefined),

    // Board
    getBoard: vi.fn().mockResolvedValue({}),
    createBoard: vi.fn().mockResolvedValue({}),
    updateBoard: vi.fn().mockResolvedValue({}),
    deleteBoard: vi.fn().mockResolvedValue(undefined),
    getBoardLabels: vi.fn().mockResolvedValue([]),
    getBoardMembers: vi.fn().mockResolvedValue([]),
    getBoardPrefs: vi.fn().mockResolvedValue({}),
    getBoardCustomFields: vi.fn().mockResolvedValue([]),
    addMemberToBoard: vi.fn().mockResolvedValue({}),
    removeMemberFromBoard: vi.fn().mockResolvedValue(undefined),

    // Labels
    createLabel: vi.fn().mockResolvedValue({}),
    updateLabel: vi.fn().mockResolvedValue({}),
    deleteLabel: vi.fn().mockResolvedValue(undefined),

    // Members
    getMember: vi.fn().mockResolvedValue({}),
    getMemberBoards: vi.fn().mockResolvedValue([]),
    getMemberCards: vi.fn().mockResolvedValue([]),
    searchMembers: vi.fn().mockResolvedValue([]),

    // Custom Fields
    getCustomField: vi.fn().mockResolvedValue({}),
    createCustomField: vi.fn().mockResolvedValue({}),
    updateCustomField: vi.fn().mockResolvedValue({}),
    deleteCustomField: vi.fn().mockResolvedValue(undefined),

    // Webhooks
    createWebhook: vi.fn().mockResolvedValue({}),
    getWebhook: vi.fn().mockResolvedValue({}),
    updateWebhook: vi.fn().mockResolvedValue({}),
    deleteWebhook: vi.fn().mockResolvedValue(undefined),

    // Organizations
    getOrganization: vi.fn().mockResolvedValue({}),
    getOrganizationBoards: vi.fn().mockResolvedValue([]),
    getOrganizationMembers: vi.fn().mockResolvedValue([]),

    // Notifications
    getMyNotifications: vi.fn().mockResolvedValue([]),
    markNotificationRead: vi.fn().mockResolvedValue({}),
    markAllNotificationsRead: vi.fn().mockResolvedValue(undefined),

    // Batch
    batch: vi.fn().mockResolvedValue([]),
  };
}
