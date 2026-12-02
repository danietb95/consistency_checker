/**
 * Señales no numéricas de un mensaje: idioma, pedido de pase a humano y datos
 * del beneficiario que el bot está pidiendo. Heurísticas deterministas y baratas;
 * los casos ambiguos (frustración implícita, tono) quedan para el LLM juez.
 */
import type { BeneficiarySlot, Language } from "../domain/types.ts";
import { HANDOFF_REQUEST_RE, LANGUAGE_MARKERS, SLOT_QUESTION_PATTERNS, WORD_RE } from "./patterns.ts";

/** Idioma dominante del mensaje, o null si no hay señal suficiente ("no sirve", "depósito"). */
export function detectLanguage(text: string): Language | null {
  const words = (text.toLowerCase().match(WORD_RE) ?? []);
  const score = (language: Language) => words.filter((w) => LANGUAGE_MARKERS[language].has(w)).length;
  const es = score("es");
  const en = score("en");
  if (es === en) return null;
  return es > en ? "es" : "en";
}

export function isHandoffRequest(text: string): boolean {
  return HANDOFF_REQUEST_RE.test(text);
}

/** Datos del beneficiario por los que el bot pregunta en este mensaje. */
export function askedSlots(text: string): BeneficiarySlot[] {
  if (!text.includes("?")) return [];
  return (Object.keys(SLOT_QUESTION_PATTERNS) as BeneficiarySlot[]).filter((slot) =>
    SLOT_QUESTION_PATTERNS[slot].test(text),
  );
}
