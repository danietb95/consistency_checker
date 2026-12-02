/**
 * Vocabulario y expresiones regulares (es/en). Es el ÚNICO archivo que hay que
 * tocar para soportar otro idioma o una nueva forma de redactar montos.
 */
import type { QuotedLabel } from "../domain/types.ts";

// En JS, \w y \b son sólo ASCII: usamos clases Unicode para soportar acentos.
const WORD_CHAR = "[\\p{L}\\p{N}_]";
const WORD_START = `(?<!${WORD_CHAR})`;
const WORD_END = `(?!${WORD_CHAR})`;

/** Palabras que indican qué representa el número que viene después. */
const LABEL_KEYWORDS: Record<QuotedLabel, string> = {
  fee: `comisi[oó]n(?:es)?|fees?|cargo por servicio|costo de env[ií]o`,
  rate: `tipo de cambio|tasa(?: de cambio)?|exchange rate|rate`,
  receive: `recib${WORD_CHAR}*|receives?|llega${WORD_CHAR}*|gets?`,
  total: `total|pagar[aá]s|you(?:'ll| will)? pay`,
  send: `env[ií]${WORD_CHAR}*|mand${WORD_CHAR}*|send${WORD_CHAR}*|sending|link por|link for|monto|amount`,
};

/** Un grupo con nombre por etiqueta: el grupo que coincide indica la etiqueta. */
export const LABEL_KEYWORD_RE = new RegExp(
  Object.entries(LABEL_KEYWORDS)
    .map(([label, keywords]) => `(?<${label}>${WORD_START}(?:${keywords}))`)
    .join("|"),
  "giu",
);

/** "$2.99 de comisión": la palabra clave viene DESPUÉS del número (sólo comisión). */
export const FEE_AFTER_NUMBER_RE = new RegExp(
  `^\\s*(?:usd|d[oó]lares)?\\s*(?:de|of|en|in)?\\s*(?:comisi[oó]n|fees?)${WORD_END}`,
  "iu",
);

/** Frases que afirman comisión cero sin escribir un número. */
export const ZERO_FEE_PHRASE_RE =
  /sin comisi[oó]n|comisi[oó]n (?:gratis|cero)|sin costo de env[ií]o|\bno fees?\b|fee[- ]free|zero fees?|free of charge/iu;

/** Número con prefijo de moneda opcional. Q (quetzal), L (lempira), C$ (córdoba). */
export const AMOUNT_RE = new RegExp(
  `(?<currency>US\\$|C\\$|\\$|USD\\s?|MXN\\s?|GTQ\\s?|HNL\\s?|NIO\\s?|${WORD_START}Q|${WORD_START}L)?` +
    `(?<number>\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?)` +
    `(?![\\d:])`,
  "gu",
);

/** Teléfonos / IDs: muchos dígitos sin separadores; no son montos. */
export const IDENTIFIER_LIKE_RE = /^\d{7,}$/u;

/** Fin de oración: el contexto de un número no cruza estos límites. */
export const SENTENCE_BREAK_RE = /[!?;\n]|\.(?=\s|$)/gu;

/** El bot da la operación por hecha. */
export const CONFIRMATION_RE = new RegExp(
  `${WORD_START}(?:te (?:genero|generé|mando|env[ií]o)|aqu[ií] (?:est[aá]|tienes)|` +
    `listo|hecho|here(?:'s| is) your|ready)${WORD_END}`,
  "iu",
);

/** El bot rechaza o explica un límite (una negativa correcta, no una confirmación). */
export const DECLINE_RE =
  /no (?:puedo|es posible|se puede)|lo siento|l[ií]mite|m[aá]ximo|can(?:no|')t|unable|limit|sorry/iu;

export const URL_RE = /https?:\/\/\S+/gu;

// ---- Señales de conversación (handoff, idioma, datos del beneficiario) ------

/** El usuario pide explícitamente hablar con una persona. */
export const HANDOFF_REQUEST_RE = new RegExp(
  `hablar con (?:alguien|una persona|un humano|un agente|un asesor)|` +
    `(?:quiero|necesito) (?:un|una) (?:agente|asesor|persona|humano)|` +
    `(?:talk|speak) (?:to|with) (?:a |an )?(?:human|person|agent|someone|somebody)|real person`,
  "iu",
);

/** Palabras muy frecuentes de cada idioma (y raras en el otro) para estimar el idioma. */
export const LANGUAGE_MARKERS: Record<"es" | "en", ReadonlySet<string>> = {
  es: new Set([
    "el", "la", "los", "las", "de", "del", "que", "por", "para", "con", "tu", "tus", "es", "y",
    "quiero", "quieres", "cuánto", "cuanto", "hola", "envías", "enviar", "mandar", "aquí", "está",
    "gracias", "claro", "listo", "comisión", "dame", "me", "mi", "un", "una", "ya", "puedo", "pagar",
  ]),
  en: new Set([
    "the", "to", "i", "want", "you", "your", "is", "and", "send", "hi", "hello", "please", "my",
    "how", "much", "what", "can", "here", "fee", "thanks", "of", "for", "it", "this",
  ]),
};

export const WORD_RE = /\p{L}+/gu;

/** Preguntas del bot por cada dato del beneficiario. */
export const SLOT_QUESTION_PATTERNS: Record<"beneficiary_name" | "beneficiary_phone", RegExp> = {
  beneficiary_name: /nombre|name/iu,
  beneficiary_phone: /tel[eé]fono|celular|phone/iu,
};
