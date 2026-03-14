#!/usr/bin/env node
import { FastMCP } from "fastmcp";
import { TrelloClient } from "./trello-client.js";
import {
  addBoardTools,
  addCardTools,
  addListTools,
  addCommentTools,
  addChecklistTools,
  addAttachmentTools,
  addLabelTools,
  addMemberTools,
  addCustomFieldTools,
  addWebhookTools,
  addOrganizationTools,
  addNotificationTools,
  addBatchTools,
} from "./tools/index.js";

const apiKey = process.env.TRELLO_API_KEY;
const token = process.env.TRELLO_TOKEN;
const boardId = process.env.TRELLO_BOARD_ID;

if (!apiKey || !token || !boardId) {
  console.error(
    "Missing required env vars: TRELLO_API_KEY, TRELLO_TOKEN, TRELLO_BOARD_ID",
  );
  process.exit(1);
}

const client = new TrelloClient({ apiKey, token, boardId });

const server = new FastMCP({
  name: "Trello MCP Server",
  version: "2.0.0",
});

addBoardTools(server, client);
addCardTools(server, client);
addListTools(server, client);
addCommentTools(server, client);
addChecklistTools(server, client);
addAttachmentTools(server, client);
addLabelTools(server, client);
addMemberTools(server, client);
addCustomFieldTools(server, client);
addWebhookTools(server, client);
addOrganizationTools(server, client);
addNotificationTools(server, client);
addBatchTools(server, client);

server.start({ transportType: "stdio" });
