/**
 * Reglas de negocio del enunciado. Se usan sólo como oráculo para validar al
 * backend: la verdad para el bot es siempre la respuesta de /quote.
 * Se inyectan (no se leen como constantes globales) para poder cambiarlas por país,
 * por versión o en pruebas sin tocar el código que las usa.
 */
export interface BusinessRules {
  minAmount: number;
  maxAmount: number;
  newUserMaxAmount: number;
  /** A partir de este monto (inclusive) la comisión es `feeAtOrAboveThreshold`. */
  feeThreshold: number;
  feeBelowThreshold: number;
  feeAtOrAboveThreshold: number;
}

export const DEFAULT_BUSINESS_RULES: BusinessRules = {
  minAmount: 10,
  maxAmount: 2999,
  newUserMaxAmount: 500,
  feeThreshold: 500,
  feeBelowThreshold: 2.99,
  feeAtOrAboveThreshold: 0,
};

export function expectedFee(amount: number, rules: BusinessRules): number {
  return amount < rules.feeThreshold ? rules.feeBelowThreshold : rules.feeAtOrAboveThreshold;
}
