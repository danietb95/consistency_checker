/**
 * Extrae los valores que el bot afirma en un mensaje y qué representa cada uno.
 *
 * Estrategia: para cada número se mira el texto inmediatamente anterior (desde el
 * número previo, sin cruzar el fin de la oración) y se toma la palabra clave más
 * cercana. Los números sin palabra clave ni moneda ("15 minutos") se ignoran.
 */
import type { Claim, ClaimLabel, QuotedLabel } from "../domain/types.ts";
import { parseNumber } from "./number-parser.ts";
import {
  AMOUNT_RE,
  FEE_AFTER_NUMBER_RE,
  IDENTIFIER_LIKE_RE,
  LABEL_KEYWORD_RE,
  SENTENCE_BREAK_RE,
  ZERO_FEE_PHRASE_RE,
} from "./patterns.ts";
import { stripUrls } from "./urls.ts";

/** Cuántos caracteres antes del número se buscan palabras clave. */
const CONTEXT_WINDOW_CHARS = 60;
/** Cuántos caracteres después del número se busca "de comisión". */
const FEE_LOOKAHEAD_CHARS = 25;
const ZERO_FEE_DECIMALS = 2;

export function extractClaims(message: string): Claim[] {
  const text = stripUrls(message);
  const claims = extractNumericClaims(text);
  const zeroFee = zeroFeeClaim(text, claims);
  return zeroFee ? [...claims, zeroFee] : claims;
}

function extractNumericClaims(text: string): Claim[] {
  const claims: Claim[] = [];
  let previousNumberEnd = 0;

  for (const match of text.matchAll(AMOUNT_RE)) {
    const start = match.index;
    const end = start + match[0].length;
    const { number, currency } = match.groups!;

    const label = IDENTIFIER_LIKE_RE.test(number)
      ? null
      : resolveLabel(text, { start, end, hasCurrency: Boolean(currency), previousNumberEnd });

    previousNumberEnd = end;
    if (label) claims.push({ label, raw: match[0].trim(), ...parseNumber(number) });
  }
  return claims;
}

interface NumberPosition {
  start: number;
  end: number;
  hasCurrency: boolean;
  previousNumberEnd: number;
}

function resolveLabel(text: string, pos: NumberPosition): ClaimLabel | null {
  return (
    labelBefore(contextBefore(text, pos)) ??
    labelAfter(text, pos.end) ??
    (pos.hasCurrency ? "money" : null)
  );
}

/** Texto entre el número anterior (o el inicio de la oración) y este número. */
function contextBefore(text: string, pos: NumberPosition): string {
  const windowStart = Math.max(pos.previousNumberEnd, pos.start - CONTEXT_WINDOW_CHARS);
  const window = text.slice(windowStart, pos.start);
  const breaks = [...window.matchAll(SENTENCE_BREAK_RE)];
  const lastBreak = breaks.at(-1);
  return lastBreak ? window.slice(lastBreak.index + lastBreak[0].length) : window;
}

/** La última palabra clave del contexto es la más cercana al número. */
function labelBefore(context: string): QuotedLabel | null {
  const last = [...context.matchAll(LABEL_KEYWORD_RE)].at(-1);
  return last ? matchedLabel(last) : null;
}

function matchedLabel(match: RegExpExecArray): QuotedLabel {
  const [label] = Object.entries(match.groups!).find(([, value]) => value !== undefined)!;
  return label as QuotedLabel;
}

function labelAfter(text: string, numberEnd: number): "fee" | null {
  const following = text.slice(numberEnd, numberEnd + FEE_LOOKAHEAD_CHARS);
  return FEE_AFTER_NUMBER_RE.test(following) ? "fee" : null;
}

/** "sin comisión" / "no fee" cuenta como comisión = 0, salvo que ya haya un número de comisión. */
function zeroFeeClaim(text: string, claims: Claim[]): Claim | null {
  if (claims.some((c) => c.label === "fee")) return null;
  const phrase = text.match(ZERO_FEE_PHRASE_RE);
  return phrase ? { label: "fee", raw: phrase[0], candidates: [0], decimals: ZERO_FEE_DECIMALS } : null;
}
