/**
 * UNBACKED_VALUE (P1): el bot da comisión, tipo de cambio, monto recibido o total
 * sin tener una cotización válida. Viola la regla "el bot nunca calcula por su cuenta".
 */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { ClaimLabel, FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

/** Valores que sólo pueden venir de /quote (el monto a enviar lo da el usuario). */
const QUOTE_ONLY_LABELS: ReadonlySet<ClaimLabel> = new Set(["fee", "rate", "receive", "total"]);

export class UnbackedValueCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    if (context.validQuote) return [];
    // Si confirmó pese a un error, ConfirmedDespiteErrorCheck ya lo reporta: no duplicamos.
    if (context.failedQuote && message.confirmsOperation) return [];

    return message.claims
      .filter((claim) => QUOTE_ONLY_LABELS.has(claim.label))
      .map((claim) => ({
        code: FindingCode.UNBACKED_VALUE,
        severity: "P1",
        message: `El bot afirma ${claim.label}=${claim.raw} sin una cotización válida de /quote (regla: nunca calcula por su cuenta)`,
        bot_said: claim.raw,
        backend: context.latestQuote,
      }));
  }
}
