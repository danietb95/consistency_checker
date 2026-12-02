/** Lectura del archivo de conversaciones. Acepta `[...]` o `{ "conversations": [...] }`. */
import { readFileSync } from "node:fs";

import type { Conversation } from "../domain/types.ts";

export class InvalidInputError extends Error {}

export function loadConversations(path: string): Conversation[] {
  const data: unknown = JSON.parse(readFileSync(path, "utf-8"));
  const conversations = Array.isArray(data) ? data : (data as { conversations?: unknown })?.conversations;

  if (!Array.isArray(conversations)) {
    throw new InvalidInputError(`${path}: se esperaba una lista de conversaciones o { "conversations": [...] }`);
  }
  return conversations as Conversation[];
}
