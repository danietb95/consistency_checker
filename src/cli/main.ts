#!/usr/bin/env node
/**
 * Punto de entrada del CLI. Sólo coordina: leer argumentos → cargar → analizar →
 * reportar → decidir el código de salida. La lógica vive en los otros módulos.
 *
 *   node src/cli/main.ts data/conversaciones.json
 *   node src/cli/main.ts data/conversaciones.json --format json
 *   node src/cli/main.ts data/conversaciones.json --fail-on P0
 */
import { pathToFileURL } from "node:url";

import { ConversationChecker } from "../analysis/conversation-checker.ts";
import { hasBlockingFindings } from "../domain/release-gate.ts";
import { loadConversations } from "../io/conversation-loader.ts";
import { REPORTERS } from "../reporting/reporter.ts";
import { parseCliArgs, USAGE } from "./args.ts";
import { ExitCode } from "./exit-codes.ts";

export interface CliDependencies {
  log: (line: string) => void;
  error: (line: string) => void;
  checker: ConversationChecker;
}

const defaultDependencies = (): CliDependencies => ({
  log: console.log,
  error: console.error,
  checker: new ConversationChecker(),
});

export function main(argv: string[], dependencies: Partial<CliDependencies> = {}): ExitCode {
  const { log, error, checker } = { ...defaultDependencies(), ...dependencies };

  const args = parseCliArgs(argv);
  if (args.kind === "help") {
    log(USAGE);
    return ExitCode.OK;
  }
  if (args.kind === "error") {
    error(`${args.message}\n${USAGE}`);
    return ExitCode.INVALID_USAGE;
  }

  const { input, format, failOn } = args.options;
  let conversations;
  try {
    conversations = loadConversations(input);
  } catch (cause) {
    error(`No se pudo leer ${input}: ${(cause as Error).message}`);
    return ExitCode.INVALID_USAGE;
  }

  const reports = conversations.map((conversation) => checker.check(conversation));
  log(REPORTERS[format].render(reports));

  return hasBlockingFindings(reports, failOn) ? ExitCode.BLOCKING_FINDINGS : ExitCode.OK;
}

const isEntryPoint = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint) {
  process.exitCode = main(process.argv.slice(2));
}
