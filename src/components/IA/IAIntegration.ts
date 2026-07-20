// ─── IAIntegration.ts ─────────────────────────────────────────────────────────
// Helpers para la integración futura de la IA con el editor TipTap y el estado
// global de la app.
//
// ESTADO ACTUAL: preparado, NO conectado.
// Cuando el módulo de IA esté listo para operar sobre el editor real:
//   1. Importar estas funciones en App.tsx o en IAPlayground
//   2. Pasar la instancia del editor TipTap y los capítulos como argumentos
//   3. Nada más cambia

import type { Editor } from '@tiptap/core'
import type { Chapter, CapituloData } from '../../types'

// ─── Helpers de selección (TipTap) ────────────────────────────────────────────

/**
 * Devuelve el texto seleccionado actualmente en el editor TipTap.
 * Retorna '' si no hay selección o si el editor no está disponible.
 *
 * Uso futuro en App.tsx:
 *   const selected = getSelectedText(editorRef.current)
 */
export function getSelectedText(editor: Editor | null): string {
  if (!editor) return ''
  const { from, to } = editor.state.selection
  if (from === to) return '' // cursor sin selección
  return editor.state.doc.textBetween(from, to, ' ')
}

/**
 * Reemplaza el texto seleccionado en TipTap con el texto nuevo.
 * No hace nada si no hay selección activa.
 *
 * Uso futuro:
 *   const rewritten = await IAService.rewriteText({ text: selected, style, apiKey })
 *   replaceSelection(editorRef.current, rewritten)
 */
export function replaceSelection(editor: Editor | null, newText: string): void {
  if (!editor) return
  const { from, to } = editor.state.selection
  if (from === to) return
  editor
    .chain()
    .focus()
    .deleteRange({ from, to })
    .insertContent(newText)
    .run()
}

// ─── Helpers de contexto narrativo ────────────────────────────────────────────

/**
 * Construye el texto plano de la historia completa para enviarlo a la IA.
 * Concatena todos los capítulos en orden, separados por un marcador.
 *
 * @param chapters      Lista de capítulos del sidebar
 * @param capituloActivo Capítulo actualmente cargado en el editor (tiene el contenido más fresco)
 * @param getContent    Función para obtener el HTML de un capítulo por id.
 *                      En modo DB: fetch a /api/capitulos/{id}
 *                      En modo legacy: localStorage.getItem(storageKey(id))
 *
 * Uso en App.tsx cuando se quiera el contexto completo:
 *   const fullStory = buildStoryContext(chapters, capituloActivo, id =>
 *     localStorage.getItem(`narrativa_chapter_${id}`) ?? ''
 *   )
 */
export function buildStoryContext(
  chapters:       Chapter[],
  capituloActivo: CapituloData | null,
  getContent:     (chapterId: number) => string,
): string {
  return chapters
    .map(ch => {
      // Para el capítulo activo usamos el contenido ya cargado en memoria
      const html = ch.id === capituloActivo?.id
        ? (capituloActivo.contenido ?? '')
        : getContent(ch.id)
      // Strip HTML: convertimos tags a espacios para evitar ruido en el prompt
      const text = html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      return `=== ${ch.title} ===\n${text}`
    })
    .join('\n\n')
}

// ─── Estructura de sugerencias ────────────────────────────────────────────────

/**
 * Tipo de sugerencia que la IA puede producir.
 * Se usará cuando IAPlayground se conecte al AnalysisPanel para mostrar
 * los hallazgos integrados en el panel lateral.
 */
export interface IASuggestion {
  type:   'incoherencia' | 'personaje' | 'mundo' | 'ritmo' | 'revision'
  title:  string
  detail: string
}

/**
 * Convierte la respuesta en texto plano de la IA en una lista de sugerencias
 * estructuradas. Estrategia: detecta líneas que empiezan con número, guion
 * o markdown heading como inicio de un nuevo ítem.
 *
 * Esta función es tolerante: si la IA no sigue el formato esperado,
 * devuelve la respuesta completa como un único ítem.
 */
export function parseIASuggestions(
  rawText: string,
  type:    IASuggestion['type'],
): IASuggestion[] {
  const lines = rawText
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)

  const suggestions: IASuggestion[] = []
  let current: { title: string; lines: string[] } | null = null

  for (const line of lines) {
    // Detecta inicio de ítem: "1. Texto", "- Texto", "* Texto", "## Texto"
    const isHeader = /^(\d+\.|[-*]|#{1,3})\s+/.test(line)
    if (isHeader) {
      if (current) {
        suggestions.push({
          type,
          title:  current.title,
          detail: current.lines.join(' ').trim(),
        })
      }
      current = {
        title: line.replace(/^(\d+\.|[-*]|#{1,3})\s+/, ''),
        lines: [],
      }
    } else if (current) {
      current.lines.push(line)
    }
  }

  if (current) {
    suggestions.push({
      type,
      title:  current.title,
      detail: current.lines.join(' ').trim(),
    })
  }

  // Si no se detectó ningún ítem estructurado, devuelve el texto completo como un bloque
  if (suggestions.length === 0 && rawText.trim()) {
    suggestions.push({ type, title: 'Análisis', detail: rawText.trim() })
  }

  return suggestions
}
