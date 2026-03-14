import axios, { AxiosInstance } from 'axios';
import {
  TrelloConfig, TrelloCard, TrelloList, TrelloAction, TrelloMember,
  TrelloLabel, TrelloComment, TrelloChecklist, TrelloAttachment,
  TrelloBoard, TrelloCustomField, TrelloCustomFieldItem,
  TrelloWebhook, TrelloOrganization, TrelloNotification,
} from './types.js';
import { createTrelloRateLimiters } from './rate-limiter.js';

export class TrelloClient {
  private axiosInstance: AxiosInstance;
  private rateLimiter;

  constructor(private config: TrelloConfig) {
    this.axiosInstance = axios.create({
      baseURL: 'https://api.trello.com/1',
      params: {
        key: config.apiKey,
        token: config.token,
      },
    });

    this.rateLimiter = createTrelloRateLimiters();

    // Add rate limiting interceptor
    this.axiosInstance.interceptors.request.use(async (config) => {
      await this.rateLimiter.waitForAvailable();
      return config;
    });
  }

  private async handleRequest<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 429) {
          // Rate limit exceeded, wait and retry
          await new Promise(resolve => setTimeout(resolve, 1000));
          return this.handleRequest(request);
        }
        throw new Error(`Trello API error: ${error.response?.data?.message ?? error.message}`);
      }
      throw error;
    }
  }

  async getCardsByList(listId: string): Promise<TrelloCard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/lists/${listId}/cards`);
      return response.data;
    });
  }

  async getLists(): Promise<TrelloList[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${this.config.boardId}/lists`);
      return response.data;
    });
  }

  async getRecentActivity(limit: number = 10): Promise<TrelloAction[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${this.config.boardId}/actions`, {
        params: { limit },
      });
      return response.data;
    });
  }

  async addCard(params: {
    listId: string;
    name: string;
    description?: string;
    dueDate?: string;
    labels?: string[];
  }): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/cards', {
        idList: params.listId,
        name: params.name,
        desc: params.description,
        due: params.dueDate,
        idLabels: params.labels,
      });
      return response.data;
    });
  }

  async updateCard(params: {
    cardId: string;
    name?: string;
    description?: string;
    dueDate?: string;
    startDate?: string;
    dueComplete?: boolean;
    labels?: string[];
    idMembers?: string[];
    cover?: { color?: string; brightness?: string; size?: string };
  }): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const body: Record<string, unknown> = {};
      if (params.name !== undefined) body.name = params.name;
      if (params.description !== undefined) body.desc = params.description;
      if (params.dueDate !== undefined) body.due = params.dueDate;
      if (params.startDate !== undefined) body.start = params.startDate;
      if (params.dueComplete !== undefined) body.dueComplete = params.dueComplete;
      if (params.labels !== undefined) body.idLabels = params.labels;
      if (params.idMembers !== undefined) body.idMembers = params.idMembers;
      if (params.cover !== undefined) body.cover = params.cover;
      const response = await this.axiosInstance.put(`/cards/${params.cardId}`, body);
      return response.data;
    });
  }

  async moveCard(cardId: string, listId: string, position?: string): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/cards/${cardId}`, {
        idList: listId,
        ...(position !== undefined && { pos: position }),
      });
      return response.data;
    });
  }

  async archiveCard(cardId: string): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/cards/${cardId}`, {
        closed: true,
      });
      return response.data;
    });
  }

  async addList(name: string): Promise<TrelloList> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/lists', {
        name,
        idBoard: this.config.boardId,
      });
      return response.data;
    });
  }

  async archiveList(listId: string): Promise<TrelloList> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/lists/${listId}/closed`, {
        value: true,
      });
      return response.data;
    });
  }

  async getMyCards(): Promise<TrelloCard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/members/me/cards');
      return response.data;
    });
  }

  async getCard(cardId: string): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/cards/${cardId}`, {
        params: { members: true, member_fields: 'fullName,username' },
      });
      return response.data;
    });
  }

  async getBoardLabels(): Promise<TrelloLabel[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${this.config.boardId}/labels`);
      return response.data;
    });
  }

  async getBoardMembers(): Promise<TrelloMember[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${this.config.boardId}/members`);
      return response.data;
    });
  }

  async addComment(cardId: string, text: string): Promise<TrelloComment> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/cards/${cardId}/actions/comments`, {
        text,
      });
      return response.data;
    });
  }

  async getComments(cardId: string): Promise<TrelloComment[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/cards/${cardId}/actions`, {
        params: { filter: 'commentCard' },
      });
      return response.data;
    });
  }

  async getChecklists(cardId: string): Promise<TrelloChecklist[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/cards/${cardId}/checklists`);
      return response.data;
    });
  }

  async addChecklist(cardId: string, name: string): Promise<TrelloChecklist> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/checklists', {
        idCard: cardId,
        name,
      });
      return response.data;
    });
  }

  async addCheckItem(checklistId: string, name: string): Promise<any> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/checklists/${checklistId}/checkItems`, {
        name,
      });
      return response.data;
    });
  }

  async updateCheckItem(cardId: string, checkItemId: string, state: 'complete' | 'incomplete'): Promise<any> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/cards/${cardId}/checkItem/${checkItemId}`, {
        state,
      });
      return response.data;
    });
  }

  async getCardAttachments(cardId: string): Promise<TrelloAttachment[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/cards/${cardId}/attachments`);
      return response.data;
    });
  }

  async addAttachment(cardId: string, url: string, name?: string): Promise<TrelloAttachment> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/cards/${cardId}/attachments`, {
        url,
        ...(name !== undefined && { name }),
      });
      return response.data;
    });
  }

  async removeAttachment(cardId: string, attachmentId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/cards/${cardId}/attachments/${attachmentId}`);
    });
  }

  async searchAllBoards(query: string, limit: number = 10): Promise<any> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/search', {
        params: {
          query,
          modelTypes: 'all',
          boards_limit: limit,
          cards_limit: limit,
          organization: true,
        },
      });
      return response.data;
    });
  }

  // ── Card extras ──

  async deleteCard(cardId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/cards/${cardId}`);
    });
  }

  async assignMemberToCard(cardId: string, memberId: string): Promise<TrelloMember[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/cards/${cardId}/idMembers`, {
        value: memberId,
      });
      return response.data;
    });
  }

  async removeMemberFromCard(cardId: string, memberId: string): Promise<TrelloMember[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.delete(`/cards/${cardId}/idMembers/${memberId}`);
      return response.data;
    });
  }

  async addLabelToCard(cardId: string, labelId: string): Promise<string[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/cards/${cardId}/idLabels`, {
        value: labelId,
      });
      return response.data;
    });
  }

  async removeLabelFromCard(cardId: string, labelId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/cards/${cardId}/idLabels/${labelId}`);
    });
  }

  async getCardMembersVoted(cardId: string): Promise<TrelloMember[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/cards/${cardId}/membersVoted`);
      return response.data;
    });
  }

  async voteOnCard(cardId: string, memberId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.post(`/cards/${cardId}/membersVoted`, {
        value: memberId,
      });
    });
  }

  async removeVoteFromCard(cardId: string, memberId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/cards/${cardId}/membersVoted/${memberId}`);
    });
  }

  // ── List extras ──

  async updateList(listId: string, params: {
    name?: string;
    closed?: boolean;
    pos?: string | number;
  }): Promise<TrelloList> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/lists/${listId}`, params);
      return response.data;
    });
  }

  async moveAllCards(listId: string, destinationListId: string, destinationBoardId?: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.post(`/lists/${listId}/moveAllCards`, {
        idBoard: destinationBoardId ?? this.config.boardId,
        idList: destinationListId,
      });
    });
  }

  async archiveAllCardsInList(listId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.post(`/lists/${listId}/archiveAllCards`);
    });
  }

  // ── Comment extras ──

  async deleteComment(actionId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/actions/${actionId}`);
    });
  }

  async updateComment(actionId: string, text: string): Promise<TrelloComment> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/actions/${actionId}`, { text });
      return response.data;
    });
  }

  // ── Checklist extras ──

  async updateChecklist(checklistId: string, params: { name?: string; pos?: string | number }): Promise<TrelloChecklist> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/checklists/${checklistId}`, params);
      return response.data;
    });
  }

  async deleteChecklist(checklistId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/checklists/${checklistId}`);
    });
  }

  async deleteCheckItem(checklistId: string, checkItemId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/checklists/${checklistId}/checkItems/${checkItemId}`);
    });
  }

  // ── Board CRUD ──

  async getBoard(boardId?: string): Promise<TrelloBoard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${boardId ?? this.config.boardId}`);
      return response.data;
    });
  }

  async createBoard(params: {
    name: string;
    desc?: string;
    defaultLists?: boolean;
    idOrganization?: string;
  }): Promise<TrelloBoard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/boards', {
        name: params.name,
        desc: params.desc,
        defaultLists: params.defaultLists,
        idOrganization: params.idOrganization,
      });
      return response.data;
    });
  }

  async updateBoard(boardId: string, params: {
    name?: string;
    desc?: string;
    closed?: boolean;
  }): Promise<TrelloBoard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/boards/${boardId}`, params);
      return response.data;
    });
  }

  async deleteBoard(boardId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/boards/${boardId}`);
    });
  }

  async getBoardPrefs(boardId?: string): Promise<Record<string, unknown>> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${boardId ?? this.config.boardId}`, {
        params: { fields: 'prefs' },
      });
      return response.data.prefs;
    });
  }

  // ── Label CRUD ──

  async createLabel(params: {
    name: string;
    color: string;
    idBoard?: string;
  }): Promise<TrelloLabel> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/labels', {
        name: params.name,
        color: params.color,
        idBoard: params.idBoard ?? this.config.boardId,
      });
      return response.data;
    });
  }

  async updateLabel(labelId: string, params: { name?: string; color?: string }): Promise<TrelloLabel> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/labels/${labelId}`, params);
      return response.data;
    });
  }

  async deleteLabel(labelId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/labels/${labelId}`);
    });
  }

  // ── Member extras ──

  async getMember(memberId: string): Promise<TrelloMember> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/members/${memberId}`);
      return response.data;
    });
  }

  async getMemberBoards(memberId: string): Promise<TrelloBoard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/members/${memberId}/boards`);
      return response.data;
    });
  }

  async getMemberCards(memberId: string): Promise<TrelloCard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/members/${memberId}/cards`);
      return response.data;
    });
  }

  async addMemberToBoard(boardId: string, memberId: string, type: 'normal' | 'admin' | 'observer' = 'normal'): Promise<TrelloMember> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/boards/${boardId}/members/${memberId}`, { type });
      return response.data;
    });
  }

  async removeMemberFromBoard(boardId: string, memberId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/boards/${boardId}/members/${memberId}`);
    });
  }

  async searchMembers(query: string, limit: number = 8): Promise<TrelloMember[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/search/members', {
        params: { query, limit },
      });
      return response.data;
    });
  }

  // ── Custom Fields ──

  async getBoardCustomFields(boardId?: string): Promise<TrelloCustomField[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${boardId ?? this.config.boardId}/customFields`);
      return response.data;
    });
  }

  async getCustomField(fieldId: string): Promise<TrelloCustomField> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/customFields/${fieldId}`);
      return response.data;
    });
  }

  async createCustomField(params: {
    name: string;
    type: 'checkbox' | 'date' | 'list' | 'number' | 'text';
    idModel?: string;
    displayCardFront?: boolean;
  }): Promise<TrelloCustomField> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/customFields', {
        idModel: params.idModel ?? this.config.boardId,
        modelType: 'board',
        name: params.name,
        type: params.type,
        display: { cardFront: params.displayCardFront ?? true },
        pos: 'bottom',
      });
      return response.data;
    });
  }

  async updateCustomField(fieldId: string, params: { name?: string }): Promise<TrelloCustomField> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/customFields/${fieldId}`, params);
      return response.data;
    });
  }

  async deleteCustomField(fieldId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/customFields/${fieldId}`);
    });
  }

  async getCardCustomFieldItems(cardId: string): Promise<TrelloCustomFieldItem[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/cards/${cardId}/customFieldItems`);
      return response.data;
    });
  }

  async setCardCustomFieldValue(cardId: string, fieldId: string, value: Record<string, string>): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.put(`/cards/${cardId}/customField/${fieldId}/item`, { value });
    });
  }

  // ── Webhooks ──

  async createWebhook(params: {
    callbackURL: string;
    idModel: string;
    description?: string;
    active?: boolean;
  }): Promise<TrelloWebhook> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/webhooks', params);
      return response.data;
    });
  }

  async getWebhook(webhookId: string): Promise<TrelloWebhook> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/webhooks/${webhookId}`);
      return response.data;
    });
  }

  async updateWebhook(webhookId: string, params: {
    callbackURL?: string;
    idModel?: string;
    description?: string;
    active?: boolean;
  }): Promise<TrelloWebhook> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/webhooks/${webhookId}`, params);
      return response.data;
    });
  }

  async deleteWebhook(webhookId: string): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.delete(`/webhooks/${webhookId}`);
    });
  }

  // ── Organizations ──

  async getOrganization(orgId: string): Promise<TrelloOrganization> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/organizations/${orgId}`);
      return response.data;
    });
  }

  async getOrganizationBoards(orgId: string): Promise<TrelloBoard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/organizations/${orgId}/boards`);
      return response.data;
    });
  }

  async getOrganizationMembers(orgId: string): Promise<TrelloMember[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/organizations/${orgId}/members`);
      return response.data;
    });
  }

  // ── Notifications ──

  async getMyNotifications(limit: number = 10, readFilter: 'all' | 'read' | 'unread' = 'all'): Promise<TrelloNotification[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/members/me/notifications', {
        params: { limit, read_filter: readFilter },
      });
      return response.data;
    });
  }

  async markNotificationRead(notificationId: string): Promise<TrelloNotification> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/notifications/${notificationId}`, {
        unread: false,
      });
      return response.data;
    });
  }

  async markAllNotificationsRead(): Promise<void> {
    return this.handleRequest(async () => {
      await this.axiosInstance.post('/notifications/all/read');
    });
  }

  // ── Batch ──

  async batch(urls: string[]): Promise<unknown[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/batch', {
        params: { urls: urls.join(',') },
      });
      return response.data;
    });
  }
}
