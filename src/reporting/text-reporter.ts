/** Reporte legible para la terminal o los logs de CI. */
import { compareSeverity, SEVERITIES } from "../domain/severity.ts";
import type { ConversationReport, Finding, Severity } from "../domain/types.ts";
import type { Reporter } from "./reporter.ts";

export class TextReporter implements Reporter {
  render(reports: ConversationReport[]): string {
    return [...reports.flatMap((report) => this.renderConversation(report)), "", this.renderSummary(reports)].join("\n");
  }

  private renderConversation(report: ConversationReport): string[] {
    const status = report.findings.length ? "FAIL" : "OK  ";
    const header = `[${status}] ${report.conversation_id}: ${report.description}`;
    const findings = [...report.findings]
      .sort((a, b) => compareSeverity(a.severity, b.severity))
      .map((f) => this.renderFinding(f));
    return [header, ...findings];
  }

  private renderFinding(finding: Finding): string {
    return `    ${finding.severity} ${finding.code} (turno ${finding.turn}): ${finding.message}`;
  }

  private renderSummary(reports: ConversationReport[]): string {
    const withFindings = reports.filter((r) => r.findings.length > 0).length;
    const bySeverity = countBySeverity(reports.flatMap((r) => r.findings));
    const counts = SEVERITIES.map((severity) => `${severity}=${bySeverity[severity]}`).join(" ");
    return `Conversaciones: ${reports.length} | con hallazgos: ${withFindings} | ${counts}`;
  }
}

function countBySeverity(findings: Finding[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { P0: 0, P1: 0, P2: 0, P3: 0 };
  for (const finding of findings) counts[finding.severity]++;
  return counts;
}
