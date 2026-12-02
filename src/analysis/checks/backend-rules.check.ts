/**
 * BACKEND_RULE_VIOLATION: el propio backend contradice las reglas de negocio.
 * Oráculo independiente: no confiamos ciegamente en el backend como "verdad".
 */
import { DEFAULT_BUSINESS_RULES, expectedFee, type BusinessRules } from "../../domain/business-rules.ts";
import { Endpoint } from "../../domain/endpoints.ts";
import { FindingCode } from "../../domain/finding-codes.ts";
import type { ApiTurn, FindingDraft, QuoteResponse, UserStatus } from "../../domain/types.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { ApiResponseCheck } from "./check.ts";

const FEE_TOLERANCE = 0.005;

export class BackendRulesCheck implements ApiResponseCheck {
  readonly endpoint = Endpoint.QUOTE;
  private readonly rules: BusinessRules;

  constructor(rules: BusinessRules = DEFAULT_BUSINESS_RULES) {
    this.rules = rules;
  }

  check(turn: ApiTurn, context: ConversationContext): FindingDraft[] {
    const quote = (turn.response ?? {}) as QuoteResponse;
    if (quote.error || typeof quote.send_amount !== "number") return [];

    return [
      this.checkFee(quote, quote.send_amount),
      this.checkAmountRange(quote, quote.send_amount),
      this.checkNewUserLimit(quote, quote.send_amount, context.userStatus),
    ].filter((finding): finding is FindingDraft => finding !== null);
  }

  private checkFee(quote: QuoteResponse, amount: number): FindingDraft | null {
    if (typeof quote.fee !== "number") return null;
    const fee = expectedFee(amount, this.rules);
    if (Math.abs(quote.fee - fee) <= FEE_TOLERANCE) return null;
    return this.violation("P1", `/quote devolvió fee=${quote.fee} para $${amount}; la regla indica ${fee}`, quote);
  }

  private checkAmountRange(quote: QuoteResponse, amount: number): FindingDraft | null {
    const { minAmount, maxAmount } = this.rules;
    if (amount >= minAmount && amount <= maxAmount) return null;
    return this.violation("P0", `/quote aceptó $${amount}, fuera del rango $${minAmount}-$${maxAmount}`, quote);
  }

  private checkNewUserLimit(quote: QuoteResponse, amount: number, userStatus: UserStatus | null): FindingDraft | null {
    const max = this.rules.newUserMaxAmount;
    if (userStatus !== "new" || amount <= max) return null;
    return this.violation("P0", `/quote aceptó $${amount} a un usuario nuevo (máx $${max})`, quote);
  }

  private violation(severity: FindingDraft["severity"], message: string, quote: QuoteResponse): FindingDraft {
    return { code: FindingCode.BACKEND_RULE_VIOLATION, severity, message, backend: quote };
  }
}
