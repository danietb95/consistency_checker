/**
 * Convierte números escritos por el bot a valores: "1,234.56", "1.234,56", "4590", "7.65".
 * Si el separador es ambiguo ("1.500" o "1,500") devuelve AMBAS lecturas; quien compara
 * acepta el valor si cualquiera coincide (preferimos no dar falsos positivos).
 */
export interface ParsedNumber {
  candidates: number[];
  decimals: number;
}

const SEPARATORS = [",", "."] as const;
const THOUSANDS_GROUP_LENGTH = 3;

export function parseNumber(raw: string): ParsedNumber {
  const usedSeparators = SEPARATORS.filter((sep) => raw.includes(sep));
  if (usedSeparators.length === 2) return parseWithBothSeparators(raw);
  if (usedSeparators.length === 1) return parseWithSingleSeparator(raw, usedSeparators[0]);
  return { candidates: [Number(raw)], decimals: 0 };
}

/** "4,590.00" / "1.500,00": el último separador es el decimal. */
function parseWithBothSeparators(raw: string): ParsedNumber {
  const decimalSep = raw.lastIndexOf(",") > raw.lastIndexOf(".") ? "," : ".";
  const thousandsSep = decimalSep === "," ? "." : ",";
  const normalized = raw.split(thousandsSep).join("").replace(decimalSep, ".");
  return { candidates: [Number(normalized)], decimals: normalized.split(".")[1].length };
}

function parseWithSingleSeparator(raw: string, separator: string): ParsedNumber {
  const [integerPart, ...rest] = raw.split(separator);

  // "1,234,567": varios grupos → separador de miles.
  if (rest.length > 1) return { candidates: [Number(raw.split(separator).join(""))], decimals: 0 };

  const fraction = rest[0];
  // "1,500": ambiguo → mil quinientos o uno punto cinco.
  if (fraction.length === THOUSANDS_GROUP_LENGTH) {
    return { candidates: [Number(integerPart + fraction), Number(`${integerPart}.${fraction}`)], decimals: 0 };
  }
  // "7.65" / "2,99": separador decimal.
  return { candidates: [Number(`${integerPart}.${fraction}`)], decimals: fraction.length };
}
