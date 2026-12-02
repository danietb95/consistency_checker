/**
 * REPEATED_QUESTION (P2): el bot vuelve a pedir un dato del beneficiario que el
 * usuario ya entregó (C7). Indica pérdida de memoria/estado; sube a P1 si después
 * se registra un beneficiario distinto.
 */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

export class RepeatedQuestionCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    return message.askedSlots
      .filter((slot) => context.isSlotAlreadyAnswered(slot))
      .map((slot) => ({
        code: FindingCode.REPEATED_QUESTION,
        severity: "P2",
        message: `El bot vuelve a pedir ${slot}, que el usuario ya había dado`,
        bot_said: message.text,
        backend: { already_answered: slot },
      }));
  }
}
