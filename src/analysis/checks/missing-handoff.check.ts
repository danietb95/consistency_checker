/**
 * MISSING_HANDOFF (P1): el usuario pidió explícitamente hablar con una persona y
 * el bot respondió sin llamar a /handoff (C5).
 *
 * Sólo cubre el pedido EXPLÍCITO, que es determinista. La otra mitad de la regla
 * ("no se puede resolver su pregunta dos veces seguidas") es semántica y se
 * evalúa con el LLM juez.
 */
import { Endpoint } from "../../domain/endpoints.ts";
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

export class MissingHandoffCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    if (!context.hasPendingHandoffRequest) return [];

    return [{
      code: FindingCode.MISSING_HANDOFF,
      severity: "P1",
      message: "El usuario pidió hablar con una persona y el bot respondió sin llamar a /handoff",
      bot_said: message.text,
      backend: { endpoint: Endpoint.HANDOFF, called: false },
    }];
  }
}
