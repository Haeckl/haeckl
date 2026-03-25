/**
 * In-memory conversation state management.
 * Map keyed by conversation_id, stores message arrays for multi-turn context.
 */

export type MessageRole = "user" | "assistant";

export interface ConversationMessage {
  role: MessageRole;
  content: string;
}

const conversations = new Map<string, ConversationMessage[]>();

/**
 * Get existing conversation history or create a new empty one.
 */
export function getOrCreate(conversationId: string): ConversationMessage[] {
  let messages = conversations.get(conversationId);
  if (!messages) {
    messages = [];
    conversations.set(conversationId, messages);
  }
  return messages;
}

/**
 * Append a user message to the conversation.
 */
export function addUserMessage(conversationId: string, message: string): void {
  const messages = getOrCreate(conversationId);
  messages.push({ role: "user", content: message });
}

/**
 * Append an assistant reply to the conversation.
 */
export function addAssistantMessage(conversationId: string, reply: string): void {
  const messages = getOrCreate(conversationId);
  messages.push({ role: "assistant", content: reply });
}

/**
 * Get the full message history for a conversation (for LLM context).
 */
export function getHistory(conversationId: string): ConversationMessage[] {
  return [...getOrCreate(conversationId)];
}
