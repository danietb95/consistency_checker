/**
 * Contratos de las verificaciones. Separados por tipo de turno (Interface
 * Segregation): una verificación de mensajes del bot no necesita saber nada de
 * endpoints, y viceversa.
 *
 * Para agregar una verificación nueva se crea una clase que implemente una de
 * estas interfaces y se registra en default-checks.ts: no se modifica el
 * orquestador (Open/Closed).
 */
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ApiTurn, FindingDraft } from "../../domain/types.ts";

/** Revisa lo que dijo el bot contra el estado del backend. */
export interface BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[];
}

/** Revisa una respuesta del backend (p.ej. contra las reglas de negocio). */
export interface ApiResponseCheck {
  /** Endpoint al que aplica esta verificación. */
  readonly endpoint: string;
  check(turn: ApiTurn, context: ConversationContext): FindingDraft[];
}
