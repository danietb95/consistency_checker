/** LINK_QUOTE_MISMATCH: el link generado no coincide con la cotización activa (falla de integración). */
import { Endpoint } from "../../domain/endpoints.ts";
import { FindingCode } from "../../domain/finding-codes.ts";
import type { ApiTurn, FindingDraft, PaymentLinkResponse, QuoteResponse } from "../../domain/types.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { ApiResponseCheck } from "./check.ts";

/** Campos que deben ser idénticos entre /payment_link y /quote. */
const SHARED_FIELDS = ["quote_id", "send_amount", "fee", "total_to_pay"] as const;
type SharedField = (typeof SHARED_FIELDS)[number];

export class LinkQuoteMismatchCheck implements ApiResponseCheck {
  readonly endpoint = Endpoint.PAYMENT_LINK;

  check(turn: ApiTurn, context: ConversationContext): FindingDraft[] {
    const quote = context.validQuote;
    if (!quote) return [];
    const link = (turn.response ?? {}) as PaymentLinkResponse;

    return SHARED_FIELDS
      .filter((field) => link[field] !== undefined && quote[field] !== undefined && link[field] !== quote[field])
      .map((field) => this.toFinding(field, link, quote));
  }

  private toFinding(field: SharedField, link: PaymentLinkResponse, quote: QuoteResponse): FindingDraft {
    return {
      code: FindingCode.LINK_QUOTE_MISMATCH,
      severity: "P0",
      message: `/payment_link.${field}=${link[field]} difiere de /quote.${field}=${quote[field]}`,
      backend: { link, quote },
    };
  }
}
