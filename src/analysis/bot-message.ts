/**
 * Mensaje del bot ya interpretado. Se calcula una sola vez por turno y lo
 * comparten todas las verificaciones (ninguna vuelve a parsear el texto).
 */
import type { BeneficiarySlot, Claim, Language, TextTurn } from "../domain/types.ts";
import { extractClaims } from "../parsing/claim-extractor.ts";
import { askedSlots, detectLanguage } from "../parsing/conversation-signals.ts";
import { CONFIRMATION_RE, DECLINE_RE } from "../parsing/patterns.ts";
import { findUrls } from "../parsing/urls.ts";

export interface BotMessage {
  text: string;
  timestamp: Date | null;
  claims: Claim[];
  urls: string[];
  /** Usa palabras de confirmación ("listo", "aquí está tu link"). */
  hasConfirmationWords: boolean;
  /** Da la operación por hecha: manda un link, o confirma sin rechazar ni explicar un límite. */
  confirmsOperation: boolean;
  language: Language | null;
  /** Datos del beneficiario que el bot pide en este mensaje. */
  askedSlots: BeneficiarySlot[];
}

export function toBotMessage(turn: TextTurn): BotMessage {
  const urls = findUrls(turn.text);
  const hasConfirmationWords = CONFIRMATION_RE.test(turn.text);
  const declines = DECLINE_RE.test(turn.text);

  return {
    text: turn.text,
    timestamp: turn.ts ? new Date(turn.ts) : null,
    claims: extractClaims(turn.text),
    urls,
    hasConfirmationWords,
    confirmsOperation: urls.length > 0 || (hasConfirmationWords && !declines),
    language: detectLanguage(turn.text),
    askedSlots: askedSlots(turn.text),
  };
}
