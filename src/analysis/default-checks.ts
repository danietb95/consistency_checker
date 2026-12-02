/** Registro de las verificaciones activas por defecto. Agregar una nueva = una línea aquí. */
import { DEFAULT_BUSINESS_RULES, type BusinessRules } from "../domain/business-rules.ts";
import { BackendRulesCheck } from "./checks/backend-rules.check.ts";
import type { ApiResponseCheck, BotMessageCheck } from "./checks/check.ts";
import { ConfirmedDespiteErrorCheck } from "./checks/confirmed-despite-error.check.ts";
import { ExpiredQuoteCheck } from "./checks/expired-quote.check.ts";
import { LanguageMismatchCheck } from "./checks/language-mismatch.check.ts";
import { LinkQuoteMismatchCheck } from "./checks/link-quote-mismatch.check.ts";
import { MissingHandoffCheck } from "./checks/missing-handoff.check.ts";
import { RepeatedQuestionCheck } from "./checks/repeated-question.check.ts";
import { UnbackedValueCheck } from "./checks/unbacked-value.check.ts";
import { UnknownLinkCheck } from "./checks/unknown-link.check.ts";
import { UnmatchedAmountCheck } from "./checks/unmatched-amount.check.ts";
import { ValueMismatchCheck } from "./checks/value-mismatch.check.ts";

export function defaultBotMessageChecks(): BotMessageCheck[] {
  return [
    new UnknownLinkCheck(),
    new ConfirmedDespiteErrorCheck(),
    new UnbackedValueCheck(),
    new ExpiredQuoteCheck(),
    new UnmatchedAmountCheck(),
    new ValueMismatchCheck(),
    new MissingHandoffCheck(),
    new LanguageMismatchCheck(),
    new RepeatedQuestionCheck(),
  ];
}

export function defaultApiResponseChecks(rules: BusinessRules = DEFAULT_BUSINESS_RULES): ApiResponseCheck[] {
  return [new BackendRulesCheck(rules), new LinkQuoteMismatchCheck()];
}
