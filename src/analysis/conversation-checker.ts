/**
 * Orquestador: recorre la conversación turno a turno, mantiene el estado del
 * backend y delega cada turno en las verificaciones registradas.
 *
 * No conoce ninguna verificación concreta: las recibe por constructor
 * (Dependency Inversion), así que se puede probar con verificaciones falsas o
 * configurar con un subconjunto.
 */
import type { Conversation, ConversationReport, Finding, FindingDraft, Turn } from "../domain/types.ts";
import { toBotMessage } from "./bot-message.ts";
import type { ApiResponseCheck, BotMessageCheck } from "./checks/check.ts";
import { ConversationContext } from "./conversation-context.ts";
import { defaultApiResponseChecks, defaultBotMessageChecks } from "./default-checks.ts";

export interface ConversationCheckerOptions {
  botMessageChecks?: BotMessageCheck[];
  apiResponseChecks?: ApiResponseCheck[];
}

export class ConversationChecker {
  private readonly botMessageChecks: BotMessageCheck[];
  private readonly apiResponseChecks: ApiResponseCheck[];

  constructor(options: ConversationCheckerOptions = {}) {
    this.botMessageChecks = options.botMessageChecks ?? defaultBotMessageChecks();
    this.apiResponseChecks = options.apiResponseChecks ?? defaultApiResponseChecks();
  }

  check(conversation: Conversation): ConversationReport {
    const context = new ConversationContext();
    const findings: Finding[] = conversation.turns.flatMap((turn, index) =>
      this.analyzeTurn(turn, context).map((draft) => ({ conversation_id: conversation.id, turn: index, ...draft })),
    );

    return {
      conversation_id: conversation.id,
      description: conversation.description ?? "",
      findings,
    };
  }

  private analyzeTurn(turn: Turn, context: ConversationContext): FindingDraft[] {
    switch (turn.role) {
      case "api":
        context.recordApiResponse(turn);
        return this.apiResponseChecks
          .filter((check) => check.endpoint === turn.endpoint)
          .flatMap((check) => check.check(turn, context));
      case "bot": {
        const message = toBotMessage(turn);
        // Las verificaciones ven el estado ANTES de este mensaje; después se registra.
        const findings = this.botMessageChecks.flatMap((check) => check.check(message, context));
        context.recordBotMessage(message);
        return findings;
      }
      case "user":
        // El usuario no se valida, pero lo que dice cambia el estado (idioma, handoff, datos).
        context.recordUserMessage(turn.text);
        return [];
    }
  }
}
