/** Códigos de salida del CLI: es lo que lee CI para decidir si sigue o se detiene. */
export const ExitCode = {
  /** Sin hallazgos bloqueantes: el release puede seguir. */
  OK: 0,
  /** Hay hallazgos con severidad >= --fail-on: bloquear el release. */
  BLOCKING_FINDINGS: 1,
  /** Argumentos o archivo de entrada inválidos. */
  INVALID_USAGE: 2,
} as const;

export type ExitCode = (typeof ExitCode)[keyof typeof ExitCode];
