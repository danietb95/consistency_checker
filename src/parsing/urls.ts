/** Manejo de URLs dentro de los mensajes del bot. */
import { URL_RE } from "./patterns.ts";

const TRAILING_PUNCTUATION_RE = /[.,)]+$/u;

export function findUrls(text: string): string[] {
  return text.match(URL_RE) ?? [];
}

/** Quita las URLs: sus IDs ("/l/c3x9") no deben leerse como montos. */
export function stripUrls(text: string): string {
  return text.replace(URL_RE, " ");
}

/** "https://x/l/abc." → "https://x/l/abc" (puntuación pegada al final del mensaje). */
export function normalizeUrl(url: string): string {
  return url.replace(TRAILING_PUNCTUATION_RE, "");
}
