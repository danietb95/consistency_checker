/** Lectura y validación de los argumentos de línea de comandos. */
import { parseArgs } from "node:util";

import { isSeverity } from "../domain/severity.ts";
import type { Severity } from "../domain/types.ts";
import { isOutputFormat, OUTPUT_FORMATS, type OutputFormat } from "../reporting/reporter.ts";

export interface CliOptions {
  input: string;
  format: OutputFormat;
  failOn: Severity;
}

export type ParsedArgs =
  | { kind: "run"; options: CliOptions }
  | { kind: "help" }
  | { kind: "error"; message: string };

export const USAGE =
  `Uso: node src/cli/main.ts <conversaciones.json> [--format ${OUTPUT_FORMATS.join("|")}] [--fail-on P0|P1|P2|P3]`;

const DEFAULT_FORMAT: OutputFormat = "text";
const DEFAULT_FAIL_ON: Severity = "P1";

export function parseCliArgs(argv: string[]): ParsedArgs {
  let values: { format?: string; "fail-on"?: string; help?: boolean };
  let positionals: string[];
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        format: { type: "string", default: DEFAULT_FORMAT },
        "fail-on": { type: "string", default: DEFAULT_FAIL_ON },
        help: { type: "boolean", short: "h" },
      },
    }));
  } catch (error) {
    return { kind: "error", message: (error as Error).message };
  }

  if (values.help) return { kind: "help" };

  const [input] = positionals;
  const { format, "fail-on": failOn } = values;
  if (!input) return { kind: "error", message: "Falta el archivo de conversaciones" };
  if (!isOutputFormat(format)) return { kind: "error", message: `Formato inválido: ${format}` };
  if (!isSeverity(failOn)) return { kind: "error", message: `Severidad inválida: ${failOn}` };

  return { kind: "run", options: { input, format, failOn } };
}
