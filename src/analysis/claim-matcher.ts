/** Compara un valor dicho por el bot contra el valor real del backend. */
import type { Claim } from "../domain/types.ts";

/** Tolerancia mínima: medio centavo. */
const MIN_TOLERANCE = 0.005;
/** Margen para errores de representación de punto flotante. */
const FLOAT_EPSILON = 1e-9;

/**
 * Medio dígito del último decimal mostrado: si el bot dice "7.65" se acepta
 * cualquier valor real en [7.645, 7.655] (es un redondeo válido de 7.6512).
 */
export function roundingTolerance(decimalsShown: number): number {
  return Math.max(0.5 * 10 ** -decimalsShown, MIN_TOLERANCE) + FLOAT_EPSILON;
}

export function claimMatches(claim: Claim, real: number): boolean {
  const tolerance = roundingTolerance(claim.decimals);
  return claim.candidates.some((candidate) => Math.abs(candidate - real) <= tolerance);
}
