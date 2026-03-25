/**
 * Shared LLM utilities.
 */

import { AIMessage, HumanMessage } from "@langchain/core/messages";
import type { Message } from "./types.js";

/**
 * Convert our Message[] to the format required by the underlying provider.
 */
export function convertMessages(messages: Message[]) {
  return messages.map((m) =>
    m.role === "user"
      ? new HumanMessage(m.content)
      : new AIMessage(m.content)
  );
}
