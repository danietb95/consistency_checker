/**
 * *_MISMATCH: el bot dice un monto, comisión, tipo de cambio, monto recibido o
 * total distinto al de /quote (C2, C3). Es la verificación central del caso.
 */
import { MISMATCH_CODE_BY_LABEL } from "../../domain/finding-codes.ts";
import { mismatchSeverity } from "../../domain/severity-policy.ts";
import type { Claim, FindingDraft, QuoteResponse, QuotedLabel } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import { claimMatches } from "../claim-matcher.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

/** Campo de /quote contra el que se compara cada tipo de valor. */
const QUOTE_FIELD_BY_LABEL: Record<QuotedLabel, keyof QuoteResponse> = {
  send: "send_amount",
  fee: "fee",
  rate: "rate",
  receive: "receive_amount",
  total: "total_to_pay",
};

export class ValueMismatchCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    const quote = context.validQuote;
    if (!quote) return [];

    return message.claims
      .filter((claim): claim is Claim & { label: QuotedLabel } => claim.label !== "money")
      .flatMap((claim) => this.compare(claim, quote));
  }

  private compare(claim: Claim & { label: QuotedLabel }, quote: QuoteResponse): FindingDraft[] {
    const field = QUOTE_FIELD_BY_LABEL[claim.label];
    const real = quote[field];
    if (typeof real !== "number" || claimMatches(claim, real)) return [];

    return [{
      code: MISMATCH_CODE_BY_LABEL[claim.label],
      severity: mismatchSeverity(claim.label, claim.candidates[0], real),
      message: `El bot dice ${claim.label}=${claim.raw}; el backend dice ${field}=${real}`,
      bot_said: claim.raw,
      backend: { [field]: real },
    }];
  }
}
