export interface TrelloConfig {
  apiKey: string;
  token: string;
  boardId: string;
}

export interface TrelloCard {
  id: string;
  name: string;
  desc: string;
  due: string | null;
  start: string | null;
  dueComplete: boolean;
  idList: string;
  idLabels: string[];
  idMembers: string[];
  closed: boolean;
  url: string;
  dateLastActivity: string;
  cover?: TrelloCardCover;
}

export interface TrelloCardCover {
  idAttachment: string | null;
  color: string | null;
  idUploadedBackground: string | null;
  size: "normal" | "full";
  brightness: "dark" | "light";
}

export interface TrelloList {
  id: string;
  name: string;
  closed: boolean;
  idBoard: string;
  pos: number;
}

export interface TrelloAction {
  id: string;
  idMemberCreator: string;
  type: string;
  date: string;
  data: {
    text?: string;
    card?: {
      id: string;
      name: string;
    };
    list?: {
      id: string;
      name: string;
    };
    board: {
      id: string;
      name: string;
    };
  };
  memberCreator: {
    id: string;
    fullName: string;
    username: string;
  };
}

export interface TrelloLabel {
  id: string;
  name: string;
  color: string;
}

export interface TrelloMember {
  id: string;
  fullName: string;
  username: string;
  avatarUrl: string | null;
}

export interface TrelloComment {
  id: string;
  idMemberCreator: string;
  date: string;
  data: {
    text: string;
    card: {
      id: string;
      name: string;
    };
  };
  memberCreator: {
    id: string;
    fullName: string;
    username: string;
  };
}

export interface TrelloChecklist {
  id: string;
  name: string;
  idCard: string;
  checkItems: TrelloCheckItem[];
}

export interface TrelloCheckItem {
  id: string;
  name: string;
  state: "complete" | "incomplete";
  pos: number;
}

export interface TrelloAttachment {
  id: string;
  name: string;
  url: string;
  date: string;
  edgeColor: string | null;
  idMember: string;
  isUpload: boolean;
  previews: unknown[];
}

export interface TrelloBoard {
  id: string;
  name: string;
  desc: string;
  closed: boolean;
  url: string;
  shortUrl: string;
  prefs: Record<string, unknown>;
  labelNames: Record<string, string>;
}

export interface TrelloCustomField {
  id: string;
  idModel: string;
  modelType: string;
  fieldGroup: string;
  display: { cardFront: boolean };
  name: string;
  pos: number;
  type: "checkbox" | "date" | "list" | "number" | "text";
  options?: TrelloCustomFieldOption[];
}

export interface TrelloCustomFieldOption {
  id: string;
  idCustomField: string;
  value: { text: string };
  color: string;
  pos: number;
}

export interface TrelloCustomFieldItem {
  id: string;
  idCustomField: string;
  idModel: string;
  modelType: string;
  value: Record<string, string>;
}

export interface TrelloWebhook {
  id: string;
  description: string;
  idModel: string;
  callbackURL: string;
  active: boolean;
  consecutiveFailures: number;
  firstConsecutiveFailDate: string | null;
}

export interface TrelloOrganization {
  id: string;
  name: string;
  displayName: string;
  desc: string;
  url: string;
  website: string | null;
}

export interface TrelloNotification {
  id: string;
  unread: boolean;
  type: string;
  date: string;
  data: Record<string, unknown>;
  idMemberCreator: string;
  memberCreator: {
    id: string;
    fullName: string;
    username: string;
  };
}

export interface RateLimiter {
  canMakeRequest(): boolean;
  waitForAvailableToken(): Promise<void>;
}
