/**
 * Estado de la conversación conocido hasta el turno actual: lo que respondió el
 * backend (status, cotización activa, links, handoff) y lo que ya pasó en el
 * diálogo (idioma del usuario, pedido de humano pendiente, datos ya entregados).
 */
import { Endpoint } from "../domain/endpoints.ts";
import type {
  ApiTurn,
  BeneficiarySlot,
  Language,
  PaymentLinkResponse,
  QuoteResponse,
  UserStatus,
  UserStatusResponse,
} from "../domain/types.ts";
import { detectLanguage, isHandoffRequest } from "../parsing/conversation-signals.ts";
import { normalizeUrl } from "../parsing/urls.ts";
import type { BotMessage } from "./bot-message.ts";

export class ConversationContext {
  // ---- Backend ----
  private currentUserStatus: UserStatus | null = null;
  private currentQuote: QuoteResponse | null = null;
  private readonly paymentLinks = new Map<string, PaymentLinkResponse>();

  // ---- Diálogo ----
  private currentUserLanguage: Language | null = null;
  private handoffRequestPending = false;
  private readonly slotsAskedByBot = new Set<BeneficiarySlot>();
  private readonly slotsAnsweredByUser = new Set<BeneficiarySlot>();

  /** Actualiza el estado con una respuesta del backend. */
  recordApiResponse(turn: ApiTurn): void {
    const response = turn.response ?? {};
    switch (turn.endpoint) {
      case Endpoint.USER_STATUS:
        this.currentUserStatus = (response as UserStatusResponse).status ?? null;
        break;
      case Endpoint.QUOTE:
        // Siempre gana la última: si el usuario cambia el monto, la anterior deja de valer.
        this.currentQuote = response as QuoteResponse;
        break;
      case Endpoint.PAYMENT_LINK: {
        const link = response as PaymentLinkResponse;
        if (link.url) this.paymentLinks.set(link.url, link);
        break;
      }
      case Endpoint.HANDOFF:
        this.handoffRequestPending = false;
        break;
    }
  }

  /** Actualiza el estado con un mensaje del usuario. */
  recordUserMessage(text: string): void {
    // Conserva el último idioma reconocible: "no sirve" o "depósito" no lo cambian.
    this.currentUserLanguage = detectLanguage(text) ?? this.currentUserLanguage;
    if (isHandoffRequest(text)) this.handoffRequestPending = true;
    // Lo que el bot preguntó en su último mensaje se da por respondido.
    for (const slot of this.slotsAskedByBot) this.slotsAnsweredByUser.add(slot);
    this.slotsAskedByBot.clear();
  }

  /** Actualiza el estado después de que las verificaciones revisaron el mensaje del bot. */
  recordBotMessage(message: BotMessage): void {
    // El bot ya respondió al pedido de humano (bien o mal): no se vuelve a reportar.
    this.handoffRequestPending = false;
    for (const slot of message.askedSlots) this.slotsAskedByBot.add(slot);
  }

  // ---- Consultas: backend ----

  get userStatus(): UserStatus | null {
    return this.currentUserStatus;
  }

  /** Última respuesta de /quote, exitosa o no (null si nunca se cotizó). */
  get latestQuote(): QuoteResponse | null {
    return this.currentQuote;
  }

  /** Cotización activa sólo si fue exitosa. */
  get validQuote(): QuoteResponse | null {
    return this.currentQuote && !this.currentQuote.error ? this.currentQuote : null;
  }

  /** Cotización activa sólo si /quote devolvió error. */
  get failedQuote(): QuoteResponse | null {
    return this.currentQuote?.error ? this.currentQuote : null;
  }

  isKnownPaymentLink(url: string): boolean {
    return this.paymentLinks.has(normalizeUrl(url));
  }

  // ---- Consultas: diálogo ----

  get userLanguage(): Language | null {
    return this.currentUserLanguage;
  }

  /** El usuario pidió una persona y todavía no se llamó a /handoff. */
  get hasPendingHandoffRequest(): boolean {
    return this.handoffRequestPending;
  }

  isSlotAlreadyAnswered(slot: BeneficiarySlot): boolean {
    return this.slotsAnsweredByUser.has(slot);
  }
}
