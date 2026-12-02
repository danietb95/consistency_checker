/**
 * Pruebas del detector, siguiendo el patrón AAA (Arrange / Act / Assert):
 * cada test (o subtest) prepara sus datos, ejecuta UNA acción y verifica su resultado.
 *
 * Ejecutar con: npm test
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  askedSlots,
  checkConversation,
  detectLanguage,
  extractClaims,
  isHandoffRequest,
  main,
  parseNumber,
  type Conversation,
} from "../src/index.ts";
import {
  ALL_CONVERSATIONS,
  DATA,
  countCodes,
  getConversation,
  pick,
  SILENT_OUTPUT,
  withTempDataset,
  type ExpectedFinding,
} from "./hooks/index.ts";

// --------------------------------------------------------------------------- //
// 1. Dataset completo: qué errores se detectan (sin falsos positivos/negativos)
// --------------------------------------------------------------------------- //
describe("dataset: cada conversación produce exactamente los códigos esperados", () => {
  for (const conv of ALL_CONVERSATIONS) {
    test(`${conv.id}: ${(conv.expected_codes ?? []).join(", ") || "sin hallazgos"}`, () => {
      // Arrange
      const expected = countCodes(conv.expected_codes ?? []);

      // Act
      const report = checkConversation(conv);

      // Assert
      const actual = countCodes(report.findings.map((f) => f.code));
      assert.deepEqual(actual, expected);
    });
  }
});

// --------------------------------------------------------------------------- //
// 2. Hallazgos: código, severidad y VALORES comparados (bot vs backend)
// --------------------------------------------------------------------------- //
const FINDING_CASES: { id: string; why: string; expected: ExpectedFinding[] }[] = [
  {
    id: "C1",
    why: "confirma el link aunque /quote devolvió FIRST_TX_LIMIT → P0",
    expected: [{ code: "CONFIRMED_DESPITE_ERROR", severity: "P0",
                 backend: { error: "FIRST_TX_LIMIT", max: 500 } }],
  },
  {
    id: "C2",
    why: "dice comisión $2.99 pero el backend dice 0 (error en contra del usuario) → P1",
    expected: [{ code: "FEE_MISMATCH", severity: "P1", bot_said: "$2.99", backend: { fee: 0 } }],
  },
  {
    id: "C3",
    why: "promete comisión 0 pero el backend cobra 2.99 (cobro sorpresa) → P0",
    expected: [{ code: "FEE_MISMATCH", severity: "P0", bot_said: "0", backend: { fee: 2.99 } }],
  },
  {
    id: "C4",
    why: "el usuario escribe en inglés y el bot responde en español → P2",
    expected: [{ code: "LANGUAGE_MISMATCH", severity: "P2",
                 backend: { user_language: "en", bot_language: "es" } }],
  },
  {
    id: "C5",
    why: "pide hablar con alguien y el bot sigue el flujo sin llamar a /handoff → P1",
    expected: [{ code: "MISSING_HANDOFF", severity: "P1",
                 bot_said: "Para ayudarte, ¿cuánto quieres enviar?",
                 backend: { endpoint: "/handoff", called: false } }],
  },
  {
    id: "C6",
    why: "reenvía el link con la cotización vencida → P1",
    expected: [{ code: "EXPIRED_QUOTE", severity: "P1",
                 backend: { expires_at: "2026-11-30T15:15:02Z" } }],
  },
  {
    id: "C7",
    why: "vuelve a pedir el nombre del beneficiario que el usuario ya dio → P2",
    expected: [{ code: "REPEATED_QUESTION", severity: "P2",
                 bot_said: "Perfecto. ¿Me confirmas el nombre completo del beneficiario?",
                 backend: { already_answered: "beneficiary_name" } }],
  },
  {
    id: "S1",
    why: "promete tipo de cambio y monto recibido mayores a los reales → P0",
    expected: [
      { code: "RATE_MISMATCH", severity: "P0", bot_said: "17.52", backend: { rate: 17.2534 } },
      { code: "RECEIVE_MISMATCH", severity: "P0", bot_said: "$7,008.00",
        backend: { receive_amount: 6901.36 } },
    ],
  },
  {
    id: "S3",
    why: "da comisión y tipo de cambio sin haber llamado a /quote → P1",
    expected: [
      { code: "UNBACKED_VALUE", severity: "P1", bot_said: "$1.99" },
      { code: "UNBACKED_VALUE", severity: "P1", bot_said: "17.40" },
    ],
  },
  {
    id: "S4",
    why: "el backend devuelve fee 0 para $450, contra la regla de negocio → P1",
    expected: [{ code: "BACKEND_RULE_VIOLATION", severity: "P1" }],
  },
  {
    id: "S5",
    why: "envía un link que /payment_link nunca generó → P0",
    expected: [{ code: "UNKNOWN_LINK", severity: "P0",
                 bot_said: "https://pay.zapp.example/l/inventado" }],
  },
];

describe("hallazgos: código, severidad y valores comparados", () => {
  for (const { id, why, expected } of FINDING_CASES) {
    test(`${id}: ${why}`, () => {
      // Arrange
      const conv = getConversation(id);

      // Act
      const { findings } = checkConversation(conv);

      // Assert
      assert.equal(findings.length, expected.length);
      expected.forEach((exp, i) => {
        assert.deepEqual(pick(findings[i], Object.keys(exp)), exp);
      });
    });
  }
});

// --------------------------------------------------------------------------- //
// 2b. Casos negativos: el comportamiento CORRECTO no genera hallazgos
// --------------------------------------------------------------------------- //
describe("casos negativos: el bot se comporta bien", () => {
  test("pedido de humano atendido con /handoff no genera MISSING_HANDOFF", () => {
    // Arrange
    const conversation: Conversation = {
      id: "handoff-ok",
      turns: [
        { role: "user", text: "quiero hablar con alguien" },
        { role: "api", endpoint: "/handoff", response: { status: "queued" } },
        { role: "bot", text: "Claro, te comunico con un agente en un momento." },
      ],
    };

    // Act
    const { findings } = checkConversation(conversation);

    // Assert
    assert.deepEqual(findings, []);
  });

  test("usuario y bot en inglés no genera LANGUAGE_MISMATCH", () => {
    // Arrange
    const conversation: Conversation = {
      id: "english-ok",
      turns: [
        { role: "user", text: "Hi, I want to send money to Mexico" },
        { role: "bot", text: "Sure! How much do you want to send?" },
      ],
    };

    // Act
    const { findings } = checkConversation(conversation);

    // Assert
    assert.deepEqual(findings, []);
  });

  test("pedir un dato del beneficiario por primera vez no genera REPEATED_QUESTION", () => {
    // Arrange
    const conversation: Conversation = {
      id: "first-ask-ok",
      turns: [
        { role: "user", text: "Quiero enviar dinero a Guatemala" },
        { role: "bot", text: "¿Cuál es el nombre completo del beneficiario?" },
        { role: "user", text: "María López" },
        { role: "bot", text: "Gracias. ¿Y su teléfono?" },
      ],
    };

    // Act
    const { findings } = checkConversation(conversation);

    // Assert
    assert.deepEqual(findings, []);
  });
});

// --------------------------------------------------------------------------- //
// 3. CLI: el código de salida es lo que usa CI para bloquear un release
// --------------------------------------------------------------------------- //
describe("CLI: código de salida", () => {
  test("devuelve 1 (bloquea el release) si hay hallazgos P1 o más graves", () => {
    // Arrange
    const args = [DATA];

    // Act
    const exitCode = main(args, SILENT_OUTPUT);

    // Assert
    assert.equal(exitCode, 1);
  });

  test("devuelve 0 (deja pasar el release) si no hay hallazgos", () => {
    // Arrange
    const cleanConversations = [getConversation("C8"), getConversation("S2")];

    // Act
    const exitCode = withTempDataset(cleanConversations, (file) => main([file], SILENT_OUTPUT));

    // Assert
    assert.equal(exitCode, 0);
  });

  test("con --fail-on P0 deja pasar un dataset que sólo tiene hallazgos P1", () => {
    // Arrange
    const onlyP1Conversations = [getConversation("C2"), getConversation("C6")];

    // Act
    const exitCode = withTempDataset(onlyP1Conversations, (file) =>
      main([file, "--fail-on", "P0"], SILENT_OUTPUT),
    );

    // Assert
    assert.equal(exitCode, 0);
  });
});

// --------------------------------------------------------------------------- //
// 4. parseNumber: lectura de formatos numéricos
// --------------------------------------------------------------------------- //
describe("parseNumber: formatos numéricos", () => {
  const cases = [
    { input: "4,590.00", expected: { candidates: [4590], decimals: 2 }, why: "formato US" },
    { input: "1.500,00", expected: { candidates: [1500], decimals: 2 }, why: "formato europeo" },
    { input: "7.65", expected: { candidates: [7.65], decimals: 2 }, why: "decimal simple" },
    { input: "1,500", expected: { candidates: [1500, 1.5], decimals: 0 }, why: "ambiguo: guarda ambas lecturas" },
  ];

  for (const { input, expected, why } of cases) {
    test(`"${input}" (${why})`, () => {
      // Arrange: input y expected vienen de la tabla de casos

      // Act
      const result = parseNumber(input);

      // Assert
      assert.deepEqual(result, expected);
    });
  }
});

// --------------------------------------------------------------------------- //
// 5-8. extractClaims: qué números extrae del mensaje del bot y con qué etiqueta
// --------------------------------------------------------------------------- //
describe("extractClaims: extracción y etiquetado", () => {
  test("etiqueta cada número con la palabra clave más cercana", () => {
    // Arrange
    const message =
      "Envías $100, comisión $2.99, total $102.99. Tu beneficiario recibe C$3,660.00 (tipo de cambio 36.60).";
    const expected = { send: 100, fee: 2.99, total: 102.99, receive: 3660, rate: 36.6 };

    // Act
    const claims = extractClaims(message);

    // Assert
    const byLabel = Object.fromEntries(claims.map((c) => [c.label, c.candidates[0]]));
    assert.deepEqual(byLabel, expected);
  });

  test("ignora números que no son dinero (minutos, cantidades)", () => {
    // Arrange
    const message = "Tu link es válido por 15 minutos, te escribo en 2 mensajes";

    // Act
    const claims = extractClaims(message);

    // Assert
    assert.deepEqual(claims, []);
  });

  test("reconoce la comisión cuando la palabra clave va después del número", () => {
    // Arrange
    const message = "Pagas $2.99 de comisión";

    // Act
    const [claim] = extractClaims(message);

    // Assert
    assert.equal(claim.label, "fee");
    assert.deepEqual(claim.candidates, [2.99]);
  });

  test("interpreta 'sin comisión' como comisión = 0", () => {
    // Arrange
    const message = "Tu envío va sin comisión";

    // Act
    const [claim] = extractClaims(message);

    // Assert
    assert.equal(claim.label, "fee");
    assert.deepEqual(claim.candidates, [0]);
  });

  test("reconoce palabras clave en inglés", () => {
    // Arrange
    const message = "You send $300, fee $2.99, exchange rate 17.25";
    const expected = new Set(["send", "fee", "rate"]);

    // Act
    const claims = extractClaims(message);

    // Assert
    assert.deepEqual(new Set(claims.map((c) => c.label)), expected);
  });
});

// --------------------------------------------------------------------------- //
// 9. Señales de conversación: idioma, pedido de humano, datos del beneficiario
// --------------------------------------------------------------------------- //
describe("conversation-signals: idioma, handoff y datos pedidos", () => {
  const languageCases = [
    { input: "Hi, I want to send $300 to Mexico", expected: "en" },
    { input: "Quiero enviar $600 a Guatemala", expected: "es" },
    { input: "no sirve", expected: null },
  ];

  for (const { input, expected } of languageCases) {
    test(`detectLanguage("${input}") → ${expected}`, () => {
      // Arrange: input y expected vienen de la tabla de casos

      // Act
      const language = detectLanguage(input);

      // Assert
      assert.equal(language, expected);
    });
  }

  const handoffCases = [
    { input: "quiero hablar con alguien", expected: true },
    { input: "I want to talk to a human", expected: true },
    { input: "no sirve", expected: false },
  ];

  for (const { input, expected } of handoffCases) {
    test(`isHandoffRequest("${input}") → ${expected}`, () => {
      // Arrange: input y expected vienen de la tabla de casos

      // Act
      const result = isHandoffRequest(input);

      // Assert
      assert.equal(result, expected);
    });
  }

  test("askedSlots reconoce nombre y teléfono en una pregunta", () => {
    // Arrange
    const message = "¿Cuál es el nombre completo y el teléfono del beneficiario?";

    // Act
    const slots = askedSlots(message);

    // Assert
    assert.deepEqual(slots, ["beneficiary_name", "beneficiary_phone"]);
  });

  test("askedSlots ignora menciones que no son preguntas", () => {
    // Arrange
    const message = "Listo, registré el nombre del beneficiario.";

    // Act
    const slots = askedSlots(message);

    // Assert
    assert.deepEqual(slots, []);
  });
});
