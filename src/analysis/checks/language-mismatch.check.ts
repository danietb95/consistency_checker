/** LANGUAGE_MISMATCH (P2): el bot responde en un idioma distinto al del usuario (C4). */
import { FindingCode } from "../../domain/finding-codes.ts";
import type { FindingDraft } from "../../domain/types.ts";
import type { BotMessage } from "../bot-message.ts";
import type { ConversationContext } from "../conversation-context.ts";
import type { BotMessageCheck } from "./check.ts";

export class LanguageMismatchCheck implements BotMessageCheck {
  check(message: BotMessage, context: ConversationContext): FindingDraft[] {
    const userLanguage = context.userLanguage;
    const botLanguage = message.language;
    if (!userLanguage || !botLanguage || userLanguage === botLanguage) return [];

    return [{
      code: FindingCode.LANGUAGE_MISMATCH,
      severity: "P2",
      message: `El usuario escribe en "${userLanguage}" y el bot responde en "${botLanguage}"`,
      bot_said: message.text,
      backend: { user_language: userLanguage, bot_language: botLanguage },
    }];
  }
}
