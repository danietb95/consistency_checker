/** Utilidades para probar el CLI (main) con datasets armados en cada test. */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Conversation } from "../../src/index.ts";

/** Salida vacía: evita que el reporte del CLI se mezcle con la salida de los tests. */
export const SILENT_OUTPUT = { log: (): void => {}, error: (): void => {} };

/**
 * Escribe las conversaciones en un JSON temporal, ejecuta `fn` con su ruta
 * y borra el archivo al terminar, aunque `fn` falle.
 */
export function withTempDataset<T>(conversations: Conversation[], fn: (path: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "zapp-checker-"));
  const file = join(dir, "dataset.json");
  writeFileSync(file, JSON.stringify(conversations));
  try {
    return fn(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
