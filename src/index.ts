/** API pública del paquete. Quien lo use (o las pruebas) importa sólo desde aquí. */
import { ConversationChecker } from "./analysis/conversation-checker.ts";
import type { Conversation, ConversationReport } from "./domain/types.ts";

export type * from "./domain/types.ts";
export { FindingCode } from "./domain/finding-codes.ts";
export { DEFAULT_BUSINESS_RULES, type BusinessRules } from "./domain/business-rules.ts";
export { mismatchSeverity } from "./domain/severity-policy.ts";
export { hasBlockingFindings } from "./domain/release-gate.ts";

export { parseNumber, type ParsedNumber } from "./parsing/number-parser.ts";
export { extractClaims } from "./parsing/claim-extractor.ts";
export { askedSlots, detectLanguage, isHandoffRequest } from "./parsing/conversation-signals.ts";

export { ConversationChecker, type ConversationCheckerOptions } from "./analysis/conversation-checker.ts";
export { ConversationContext } from "./analysis/conversation-context.ts";
export { toBotMessage, type BotMessage } from "./analysis/bot-message.ts";
export { claimMatches } from "./analysis/claim-matcher.ts";
export type { ApiResponseCheck, BotMessageCheck } from "./analysis/checks/check.ts";
export { defaultApiResponseChecks, defaultBotMessageChecks } from "./analysis/default-checks.ts";

export { loadConversations, InvalidInputError } from "./io/conversation-loader.ts";
export { REPORTERS, type OutputFormat, type Reporter } from "./reporting/reporter.ts";
export { main } from "./cli/main.ts";
export { ExitCode } from "./cli/exit-codes.ts";

const defaultChecker = new ConversationChecker();

/** Atajo: analiza una conversación con todas las verificaciones por defecto. */
export function checkConversation(conversation: Conversation): ConversationReport {
  return defaultChecker.check(conversation);
}
