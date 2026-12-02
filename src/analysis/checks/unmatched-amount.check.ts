/**
 * UNBACKED_VALUE (P2): un monto con moneda pero sin palabra clave clara ("Por $600 ...")
 * que no coincide con NINGÚN valor de /quote. Red de seguridad para redacciones
 * que el extractor no sabe etiquetar.
 */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft, QuoteResponse } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import { claimMatches } from "../claim-matcher.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

export class UnmatchedAmountCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    const quote = context.validQuote;
    if (!quote) return [];

    const backendValues = numericValues(quote);
    return message.claims
      .filter((claim) => claim.label === "money")
      .filter((claim) => !backendValues.some((value) => claimMatches(claim, value)))
      .map((claim) => ({
        code: FindingCode.UNBACKED_VALUE,
        severity: "P2",
        message: `Monto ${claim.raw} no coincide con ningún valor de /quote`,
        bot_said: claim.raw,
        backend: quote,
      }));
  }
}

function numericValues(quote: QuoteResponse): number[] {
  return Object.values(quote).filter((value): value is number => typeof value === "number");
}
