/** Reporte en JSON, para que otra herramienta (dashboard, CI) lo procese. */
import type { ConversationReport } from "../domain/types.ts";
import type { Reporter } from "./reporter.ts";

const INDENTATION = 2;

export class JsonReporter implements Reporter {
  render(reports: ConversationReport[]): string {
    return JSON.stringify(reports, null, INDENTATION);
  }
}
