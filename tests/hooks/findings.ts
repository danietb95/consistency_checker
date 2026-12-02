/** Utilidades para comparar hallazgos en los Assert. */
import type { Finding } from "../../src/index.ts";

export type ExpectedFinding = Partial<Pick<Finding, "code" | "severity" | "bot_said" | "backend">>;

/** Cuenta ocurrencias: el orden de los hallazgos no importa, la cantidad sí. */
export function countCodes(codes: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const code of codes) counts[code] = (counts[code] ?? 0) + 1;
  return counts;
}

/** Proyecta un hallazgo sólo con los campos que el test quiere verificar. */
export function pick(finding: Finding, keys: string[]): Record<string, unknown> {
  return Object.fromEntries(keys.map((k) => [k, finding[k as keyof Finding]]));
}
