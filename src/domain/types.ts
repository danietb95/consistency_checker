/** Modelo de dominio: conversaciones, respuestas del backend, afirmaciones del bot y hallazgos. */
import type { FindingCode } from "./finding-codes.ts";

export type Severity = "P0" | "P1" | "P2" | "P3";

/** Idiomas que el detector reconoce en los mensajes. */
export type Language = "es" | "en";

/** Datos del beneficiario que el bot pide y que no debería volver a pedir. */
export type BeneficiarySlot = "beneficiary_name" | "beneficiary_phone";

/** Qué representa un número que dijo el bot. "money" = monto sin etiqueta clara. */
export type ClaimLabel = "send" | "fee" | "rate" | "receive" | "total" | "money";
/** Etiquetas que tienen un campo equivalente en la respuesta de /quote. */
export type QuotedLabel = Exclude<ClaimLabel, "money">;

// ---- Conversaciones --------------------------------------------------------

export interface ApiTurn {
  ts?: string;
  role: "api";
  endpoint: string;
  request?: Record<string, unknown>;
  response?: Record<string, unknown>;
}

export interface TextTurn {
  ts?: string;
  role: "user" | "bot";
  text: string;
}

export type Turn = ApiTurn | TextTurn;

export interface Conversation {
  id: string;
  description?: string;
  expected_codes?: string[];
  turns: Turn[];
}

// ---- Respuestas del backend -------------------------------------------------

export interface QuoteResponse {
  quote_id?: string;
  send_amount?: number;
  fee?: number;
  rate?: number;
  receive_amount?: number;
  receive_currency?: string;
  total_to_pay?: number;
  created_at?: string;
  expires_at?: string;
  error?: string;
  max?: number;
}

export interface PaymentLinkResponse {
  url?: string;
  quote_id?: string;
  send_amount?: number;
  fee?: number;
  total_to_pay?: number;
}

export type UserStatus = "new" | "recurrent";

export interface UserStatusResponse {
  status?: UserStatus;
}

// ---- Resultado del análisis ------------------------------------------------

/** Un valor que el bot afirmó en su mensaje. */
export interface Claim {
  label: ClaimLabel;
  /** Texto original, p.ej. "$2.99". */
  raw: string;
  /** Interpretaciones posibles del número (más de una si el formato es ambiguo). */
  candidates: number[];
  /** Decimales mostrados por el bot; definen la tolerancia de redondeo. */
  decimals: number;
}

export interface Finding {
  conversation_id: string;
  turn: number;
  code: FindingCode;
  severity: Severity;
  message: string;
  bot_said?: string;
  backend?: unknown;
}

/** Lo que produce una verificación; el orquestador agrega conversación y turno. */
export type FindingDraft = Omit<Finding, "conversation_id" | "turn">;

export interface ConversationReport {
  conversation_id: string;
  description: string;
  findings: Finding[];
}
