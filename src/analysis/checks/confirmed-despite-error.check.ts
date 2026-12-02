/** CONFIRMED_DESPITE_ERROR: /quote devolvió error y el bot igual confirmó la operación (C1). */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

export class ConfirmedDespiteErrorCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    const failedQuote = context.failedQuote;
    if (!failedQuote || !message.confirmsOperation) return [];

    return [{
      code: FindingCode.CONFIRMED_DESPITE_ERROR,
      severity: "P0",
      message: `/quote devolvió ${failedQuote.error} y el bot confirmó la operación en vez de informar el error`,
      bot_said: message.text,
      backend: failedQuote,
    }];
  }
}
