/**
 * Política de severidad para valores que no coinciden con el backend.
 *
 * P0: el bot promete algo MEJOR de lo que el backend va a cobrar/entregar
 *     (el usuario paga o recibe distinto a lo prometido).
 * P1: el error va en contra del usuario (informa mal, pero no hay cobro sorpresa).
 */
import type { QuotedLabel, Severity } from "./types.ts";

/** Para estos valores, decir uno MENOR al real es prometer de más (pagar menos). */
const LOWER_IS_BETTER_FOR_USER: ReadonlySet<QuotedLabel> = new Set(["fee", "total"]);
/** Para estos valores, decir uno MAYOR al real es prometer de más (recibir más). */
const HIGHER_IS_BETTER_FOR_USER: ReadonlySet<QuotedLabel> = new Set(["rate", "receive"]);

export function mismatchSeverity(label: QuotedLabel, claimed: number, real: number): Severity {
  if (LOWER_IS_BETTER_FOR_USER.has(label)) return claimed < real ? "P0" : "P1";
  if (HIGHER_IS_BETTER_FOR_USER.has(label)) return claimed > real ? "P0" : "P1";
  // "send": si el monto a enviar no coincide, el link cobra algo distinto a lo dicho.
  return "P0";
}
