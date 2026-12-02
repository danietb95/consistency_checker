/** UNKNOWN_LINK: el bot envía un link de pago que /payment_link nunca generó. */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

export class UnknownLinkCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    return message.urls
      .filter((url) => !context.isKnownPaymentLink(url))
      .map((url) => ({
        code: FindingCode.UNKNOWN_LINK,
        severity: "P0",
        message: "El bot envió un link de pago que /payment_link no generó",
        bot_said: url,
      }));
  }
}
