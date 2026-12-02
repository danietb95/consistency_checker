/** Orden de severidades y comparaciones entre ellas. */
import type { Severity } from "./types.ts";

export const SEVERITIES: readonly Severity[] = ["P0", "P1", "P2", "P3"];

const RANK: Record<Severity, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

export function isSeverity(value: unknown): value is Severity {
  return typeof value === "string" && (SEVERITIES as readonly string[]).includes(value);
}

/** Para ordenar de más grave a menos grave. */
export function compareSeverity(a: Severity, b: Severity): number {
  return RANK[a] - RANK[b];
}

/** true si `severity` es igual o más grave que `threshold` (P0 es la más grave). */
export function isAtLeast(severity: Severity, threshold: Severity): boolean {
  return RANK[severity] <= RANK[threshold];
}
