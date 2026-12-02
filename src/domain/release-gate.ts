/** Decide si un conjunto de reportes debe bloquear el release. */
import { isAtLeast } from "./severity.ts";
import type { ConversationReport, Severity } from "./types.ts";

export function hasBlockingFindings(reports: ConversationReport[], failOn: Severity): boolean {
  return reports.some((report) => report.findings.some((f) => isAtLeast(f.severity, failOn)));
}
