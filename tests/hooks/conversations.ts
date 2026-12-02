/** Acceso al dataset de conversaciones de ejemplo (data/conversaciones.json). */
import { join } from "node:path";

import { loadConversations, type Conversation } from "../../src/index.ts";

export const DATA = join(import.meta.dirname, "..", "..", "data", "conversaciones.json");
export const ALL_CONVERSATIONS: Conversation[] = loadConversations(DATA);

export function getConversation(id: string): Conversation {
  const conv = ALL_CONVERSATIONS.find((c) => c.id === id);
  if (!conv) throw new Error(`No existe la conversación ${id} en el dataset`);
  return conv;
}
