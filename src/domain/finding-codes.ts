/** Catálogo de códigos de hallazgo. Un solo lugar para no repetir strings mágicos. */
import type { QuotedLabel } from "./types.ts";

export const FindingCode = {
  SEND_MISMATCH: "SEND_MISMATCH",
  FEE_MISMATCH: "FEE_MISMATCH",
  RATE_MISMATCH: "RATE_MISMATCH",
  RECEIVE_MISMATCH: "RECEIVE_MISMATCH",
  TOTAL_MISMATCH: "TOTAL_MISMATCH",
  CONFIRMED_DESPITE_ERROR: "CONFIRMED_DESPITE_ERROR",
  EXPIRED_QUOTE: "EXPIRED_QUOTE",
  UNBACKED_VALUE: "UNBACKED_VALUE",
  UNKNOWN_LINK: "UNKNOWN_LINK",
  LINK_QUOTE_MISMATCH: "LINK_QUOTE_MISMATCH",
  BACKEND_RULE_VIOLATION: "BACKEND_RULE_VIOLATION",
  MISSING_HANDOFF: "MISSING_HANDOFF",
  LANGUAGE_MISMATCH: "LANGUAGE_MISMATCH",
  REPEATED_QUESTION: "REPEATED_QUESTION",
} as const;

export type FindingCode = (typeof FindingCode)[keyof typeof FindingCode];

export const MISMATCH_CODE_BY_LABEL: Record<QuotedLabel, FindingCode> = {
  send: FindingCode.SEND_MISMATCH,
  fee: FindingCode.FEE_MISMATCH,
  rate: FindingCode.RATE_MISMATCH,
  receive: FindingCode.RECEIVE_MISMATCH,
  total: FindingCode.TOTAL_MISMATCH,
};
