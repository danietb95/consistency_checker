/** Contrato de los formatos de salida. Agregar un formato = una clase nueva + registrarla. */
import type { ConversationReport } from "../domain/types.ts";
import { JsonReporter } from "./json-reporter.ts";
import { TextReporter } from "./text-reporter.ts";

export interface Reporter {
  render(reports: ConversationReport[]): string;
}

export const REPORTERS = {
  text: new TextReporter(),
  json: new JsonReporter(),
} as const satisfies Record<string, Reporter>;

export type OutputFormat = keyof typeof REPORTERS;

export const OUTPUT_FORMATS = Object.keys(REPORTERS) as OutputFormat[];

export function isOutputFormat(value: unknown): value is OutputFormat {
  return typeof value === "string" && value in REPORTERS;
}
