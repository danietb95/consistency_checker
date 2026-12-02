/** Endpoints del backend que el detector entiende. */
export const Endpoint = {
  USER_STATUS: "/user_status",
  QUOTE: "/quote",
  PAYMENT_LINK: "/payment_link",
  HANDOFF: "/handoff",
} as const;

export type Endpoint = (typeof Endpoint)[keyof typeof Endpoint];
