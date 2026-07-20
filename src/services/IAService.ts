// ─── IAService.ts ─────────────────────────────────────────────────────────────
// Todas las llamadas a IA se hacen desde el frontend usando la API key del usuario.
// La key NUNCA se envía al backend Laravel.
// Soporta Anthropic (sk-ant-...) y OpenAI (sk-...) con auto-detección.

import {
  rewritePrompt,
  characterAnalysisPrompt,
  worldCoherencePrompt,
  inconsistencyPrompt,
  expansionPrompt,
  editorReviewPrompt,
} from '../promptTemplates'

// ─── Tipos ───────────────────────────────────────────────────────────────────

type Provider = 'anthropic' | 'openai'

export interface IAError {
  message: string
  status?: number
}

// ─── Detección de proveedor ───────────────────────────────────────────────────
// Anthropic: sk-ant-...
// OpenAI:    sk-... (sin "ant")
function detectProvider(apiKey: string): Provider {
  return apiKey.trim().startsWith('sk-ant-') ? 'anthropic' : 'openai'
}

// ─── Llamada genérica ─────────────────────────────────────────────────────────
// Recibe el prompt del sistema y el contenido del usuario por separado
// para que cada función pública componga el mensaje de forma limpia.
async function callAI(
  systemPrompt: string,
  userContent:  string,
  apiKey:       string,
): Promise<string> {
  const key      = apiKey.trim()
  const provider = detectProvider(key)

  // El prompt completo: sistema + separador + contenido del usuario
  const fullContent = `${systemPrompt}\n\n${userContent}`

  if (provider === 'anthropic') {
    // ── Anthropic API ─────────────────────────────────────────────
    // Modelo: claude-sonnet-4-6 (balance calidad/velocidad/costo)
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key':         key,
        'anthropic-version': '2023-06-01',
        'content-type':      'application/json',
      },
      body: JSON.stringify({
        model:      'claude-sonnet-4-6',
        max_tokens: 2048,
        messages:   [{ role: 'user', content: fullContent }],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({})) as { error?: { message?: string } }
      throw new Error(err?.error?.message ?? `Error Anthropic ${res.status}`)
    }

    const data = await res.json() as { content?: Array<{ text?: string }> }
    return data.content?.[0]?.text ?? ''

  } else {
    // ── OpenAI API ───────────────────────────────────────────────
    // Modelo: gpt-4o (el más capaz disponible en la API pública)
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'content-type':  'application/json',
      },
      body: JSON.stringify({
        model:      'gpt-4o',
        max_tokens: 2048,
        messages:   [{ role: 'user', content: fullContent }],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({})) as { error?: { message?: string } }
      throw new Error(err?.error?.message ?? `Error OpenAI ${res.status}`)
    }

    const data = await res.json() as { choices?: Array<{ message?: { content?: string } }> }
    return data.choices?.[0]?.message?.content ?? ''
  }
}

// ─── API pública del servicio ─────────────────────────────────────────────────

/** Reescribe un fragmento de texto en el estilo indicado. */
export async function rewriteText({
  text,
  style,
  apiKey,
}: {
  text:   string
  style:  string
  apiKey: string
}): Promise<string> {
  return callAI(rewritePrompt(style), `TEXTO:\n${text}`, apiKey)
}

/** Analiza los personajes del texto completo en busca de inconsistencias. */
export async function analyzeCharacters({
  fullStory,
  apiKey,
}: {
  fullStory: string
  apiKey:    string
}): Promise<string> {
  return callAI(characterAnalysisPrompt(), `TEXTO COMPLETO:\n${fullStory}`, apiKey)
}

/** Analiza la coherencia del mundo narrativo (reglas, geografía, tiempo). */
export async function analyzeWorld({
  fullStory,
  apiKey,
}: {
  fullStory: string
  apiKey:    string
}): Promise<string> {
  return callAI(worldCoherencePrompt(), `TEXTO COMPLETO:\n${fullStory}`, apiKey)
}

/** Detecta todas las incoherencias narrativas, contradicciones y errores de continuidad. */
export async function detectInconsistencies({
  fullStory,
  apiKey,
}: {
  fullStory: string
  apiKey:    string
}): Promise<string> {
  return callAI(inconsistencyPrompt(), `TEXTO COMPLETO:\n${fullStory}`, apiKey)
}

/** Expande una escena según el modo: "detalle", "diálogo" o "atmósfera". */
export async function expandScene({
  text,
  mode,
  apiKey,
}: {
  text:   string
  mode:   string
  apiKey: string
}): Promise<string> {
  return callAI(expansionPrompt(mode), `FRAGMENTO:\n${text}`, apiKey)
}

/** Realiza una revisión editorial completa del texto. */
export async function editorReview({
  fullStory,
  apiKey,
}: {
  fullStory: string
  apiKey:    string
}): Promise<string> {
  return callAI(editorReviewPrompt(), `TEXTO COMPLETO:\n${fullStory}`, apiKey)
}
