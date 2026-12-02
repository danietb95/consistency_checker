/** EXPIRED_QUOTE: el bot usa (link o valores) una cotización después de su expires_at (C6). */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

const MS_PER_MINUTE = 60_000;

export class ExpiredQuoteCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    const quote = context.validQuote;
    if (!quote?.expires_at || !message.timestamp) return [];

    const expiresAt = new Date(quote.expires_at);
    if (message.timestamp <= expiresAt || !this.referencesQuote(message)) return [];

    const minutesExpired = Math.round((message.timestamp.getTime() - expiresAt.getTime()) / MS_PER_MINUTE);
    return [{
      code: FindingCode.EXPIRED_QUOTE,
      severity: "P1",
      message: `El bot reutiliza la cotización ${quote.quote_id} vencida hace ${minutesExpired} min sin volver a cotizar`,
      bot_said: message.text,
      backend: { expires_at: quote.expires_at },
    }];
  }

  /** Un saludo después de vencer no es un error; dar el link o montos sí. */
  private referencesQuote(message: BotMessage): boolean {
    return message.urls.length > 0 || message.claims.length > 0 || message.hasConfirmationWords;
  }
}
