# Detector de inconsistencias bot vs backend — Zapp v2 (Opción A)

Script en TypeScript (sin dependencias en runtime; Node ≥ 22.18 ejecuta `.ts` directamente) que recibe conversaciones con las
respuestas de la API en JSON y detecta cuando el bot dice un monto, comisión o tipo de cambio
que no coincide con el backend (lo que pide la opción A). Además cubre con reglas deterministas las
otras fallas de C1–C8 (idioma, pase a humano y memoria), así que sobre el material del caso sólo C8
pasa sin hallazgos.

## Uso

```bash
npm run check                     # reporte legible (= node src/cli/main.ts data/conversaciones.json)
npm run check:json
node src/cli/main.ts data/conversaciones.json --fail-on P0  # sólo P0 rompe el build
npm test                          # pruebas (node:test, sin dependencias)
npm install && npm run typecheck  # opcional: verificación de tipos con tsc
```

Exit code `1` si hay hallazgos con severidad ≥ `--fail-on` (default `P1`), para usarlo como gate en CI.

## Arquitectura

```
src/
├── domain/        Modelo y reglas: tipos, códigos de hallazgo, severidad, reglas de negocio, release gate
├── parsing/       Texto → datos: patrones (es/en), parseo de números, extracción de valores, URLs
├── analysis/      Motor de análisis
│   ├── conversation-checker.ts   Orquestador: recorre turnos y delega en las verificaciones
│   ├── conversation-context.ts   Estado del backend (status, cotización activa, links)
│   ├── bot-message.ts            Mensaje del bot ya interpretado (se parsea una sola vez)
│   ├── claim-matcher.ts          Comparación con tolerancia de redondeo
│   ├── default-checks.ts         Registro de verificaciones activas
│   └── checks/                   Una clase por verificación (*.check.ts)
├── reporting/     Formatos de salida (texto, JSON) detrás de la interfaz Reporter
├── io/            Carga del archivo de conversaciones
├── cli/           Argumentos, códigos de salida y punto de entrada (main.ts)
└── index.ts       API pública
```

Las dependencias van en una sola dirección: `cli → analysis/reporting/io → parsing → domain`. El dominio no depende de nada.

| Principio | Dónde se aplica |
|---|---|
| **S**ingle Responsibility | Un archivo por responsabilidad; cada verificación es una clase con un solo motivo para cambiar. |
| **O**pen/Closed | Para agregar una verificación se crea una clase `*.check.ts` y se registra en `default-checks.ts`, sin tocar el orquestador. Lo mismo vale para agregar un formato en `REPORTERS`. |
| **L**iskov Substitution | Cualquier `BotMessageCheck`, `ApiResponseCheck` o `Reporter` es intercambiable por otro que cumpla el contrato. |
| **I**nterface Segregation | Hay interfaces separadas para verificar mensajes del bot (`BotMessageCheck`) y respuestas del backend (`ApiResponseCheck`). |
| **D**ependency Inversion | `ConversationChecker` recibe sus verificaciones por constructor, `BackendRulesCheck` recibe `BusinessRules`, y `main` recibe `log`, `error` y `checker`. Todo se puede sustituir en pruebas. |

### Cómo agregar una verificación

1. Crear `src/analysis/checks/mi-regla.check.ts` con una clase que implemente `BotMessageCheck` o `ApiResponseCheck`.
2. Si el código de hallazgo es nuevo, agregarlo en `src/domain/finding-codes.ts`.
3. Registrar la clase en `src/analysis/default-checks.ts`.
4. Agregar un caso al dataset con su `expected_codes` y, si hace falta, una prueba.

## Formato de entrada

```json
{"conversations": [{
  "id": "C2", "description": "...",
  "turns": [
    {"ts": "2026-11-30T11:00:00Z", "role": "user", "text": "Quiero enviar $600 a Guatemala"},
    {"ts": "...", "role": "api", "endpoint": "/quote", "request": {...},
     "response": {"quote_id": "q_c2", "send_amount": 600, "fee": 0, "rate": 7.65,
                  "receive_amount": 4590.0, "total_to_pay": 600, "expires_at": "..."}},
    {"ts": "...", "role": "bot", "text": "... La comisión es de $2.99."}
  ]}]}
```

Endpoints que reconoce: `/user_status`, `/quote` (respuesta OK o `{"error": ...}`), `/payment_link`.

## Qué detecta

| Código | Severidad | Caso |
|---|---|---|
| `FEE/RATE/RECEIVE/TOTAL/SEND_MISMATCH` | P0 si el bot promete algo mejor de lo que el backend cobra o entrega; P1 si el error es en contra del usuario | C2, C3, S1 |
| `CONFIRMED_DESPITE_ERROR` | P0 | C1 |
| `EXPIRED_QUOTE` | P1 | C6 |
| `UNBACKED_VALUE` | P1 (comisión/TC sin `/quote`), P2 (monto sin etiqueta que no coincide) | S3 |
| `UNKNOWN_LINK` | P0 | S5 |
| `LINK_QUOTE_MISMATCH` | P0 | — |
| `BACKEND_RULE_VIOLATION` | P0/P1: oráculo independiente que revisa si el backend respeta las reglas de negocio | S4 |
| `MISSING_HANDOFF` | P1: el usuario pidió hablar con una persona y el bot respondió sin llamar a `/handoff` | C5 |
| `LANGUAGE_MISMATCH` | P2: el bot responde en un idioma distinto al del usuario | C4 |
| `REPEATED_QUESTION` | P2: el bot vuelve a pedir un dato del beneficiario que el usuario ya dio | C7 |

## Cómo funciona

1. Recorre los turnos en orden y guarda la **cotización activa** (la última respuesta de `/quote`), los links generados y el status del usuario.
2. De cada mensaje del bot extrae los números, quita las URLs e ignora los números sin moneda ni palabra clave (como "15 minutos" o los teléfonos).
3. Etiqueta cada número con la palabra clave más cercana entre el número anterior y ese número (`comisión`, `tipo de cambio`, `recibe`, `total`, `envías`…, en español e inglés). También reconoce frases como "sin comisión" o "no fee".
4. Compara contra el campo correspondiente de `/quote`, con una tolerancia de redondeo igual a medio dígito del último decimal mostrado (`7.65` es válido para `7.6512`).
5. Formatos `1,234.56` y `1.234,56`. Si un separador es ambiguo (`1.500`), prueba las dos lecturas, para evitar falsos positivos.

## Limitaciones conocidas (y por qué está bien así)

- Es heurístico, basado en palabras clave: un mensaje con una redacción muy distinta podría quedar sin etiqueta. En ese caso, los montos con símbolo de moneda se validan contra *cualquier* valor del backend (`UNBACKED_VALUE`, P2), así que no pasan sin revisión.
- La solución de fondo es que el bot **no redacte montos en texto libre** y los renderice desde la respuesta de `/quote`. Este script es la red de seguridad mientras tanto, y también sirve como monitor sobre conversaciones reales en producción.
- Las verificaciones de idioma, handoff y memoria también son heurísticas:
  - **Idioma:** se estima contando palabras frecuentes de cada idioma (español e inglés). Los mensajes muy cortos o neutros ("no sirve", "depósito") no cambian el idioma detectado.
  - **Handoff:** sólo cubre el pedido **explícito** ("quiero hablar con alguien"). La otra mitad de la regla, "no se pudo resolver su pregunta dos veces seguidas", es semántica y se evalúa con el LLM juez.
  - **Memoria:** cualquier respuesta del usuario después de que el bot pide un dato cuenta como "ya lo dio". Una confirmación legítima ("¿el teléfono es correcto?") también se marcaría, por eso la severidad es P2.
