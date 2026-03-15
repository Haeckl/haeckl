/**
 * LLM provider interface. Implementations in provider-specific files.
 */

import type { ConversationMessage } from "../conversation.js";

export interface LLMProvider {
  chat(systemPrompt: string, messages: ConversationMessage[]): Promise<string>;
}
