// ─── exportToWord.ts ─────────────────────────────────────────────────
// Responsabilidad única: convertir el HTML del editor en un archivo .docx
// y disparar la descarga en el navegador.
//
// Lo que hace por dentro:
// 1. Recibe el HTML guardado en localStorage (generado por TipTap)
// 2. Parsea el DOM para extraer párrafos, títulos y texto con formato
// 3. Usa la librería "docx" para construir el archivo Word en memoria
// 4. Usa "file-saver" para que el navegador lo descargue
//
// No necesita backend — todo ocurre en el navegador del usuario.

import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Packer,
  AlignmentType,
} from 'docx'
import { saveAs } from 'file-saver'
import type { Chapter } from '../types'

const storageKey = (id: number) => `narrativa_chapter_${id}`

// Convierte un elemento HTML en párrafos para el documento Word
function htmlElementToParagraphs(el: Element): Paragraph[] {
  const tag = el.tagName.toLowerCase()
  const text = el.textContent?.trim() || ''

  if (!text) return []

  if (tag === 'h1') {
    return [new Paragraph({ text, heading: HeadingLevel.HEADING_1 })]
  }
  if (tag === 'h2') {
    return [new Paragraph({ text, heading: HeadingLevel.HEADING_2 })]
  }
  if (tag === 'ul' || tag === 'ol') {
    return Array.from(el.querySelectorAll('li')).map(
      (li) => new Paragraph({ text: `• ${li.textContent?.trim()}` })
    )
  }

  // Párrafo normal — respeta negritas y cursivas dentro
  const runs: TextRun[] = []
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node.textContent || ''
      if (t) runs.push(new TextRun(t))
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node as Element
      const childTag = child.tagName.toLowerCase()
      const childText = child.textContent || ''
      if (childText) {
        runs.push(new TextRun({
          text: childText,
          bold:   childTag === 'strong' || childTag === 'b',
          italics: childTag === 'em' || childTag === 'i',
        }))
      }
    }
  })

  if (runs.length === 0) return []
  return [new Paragraph({ children: runs, alignment: AlignmentType.JUSTIFIED })]
}

// Función principal — llámala cuando quieras exportar
export async function exportToWord(chapters: Chapter[], filename = 'mi-novela'): Promise<void> {
  const allParagraphs: Paragraph[] = []

  chapters.forEach((chapter, index) => {
    const html = localStorage.getItem(storageKey(chapter.id)) || ''
    if (!html.trim()) return

    // Título del capítulo como separador entre capítulos
    if (index > 0) {
      allParagraphs.push(new Paragraph({ text: '' })) // línea vacía
    }
    allParagraphs.push(
      new Paragraph({ text: chapter.title, heading: HeadingLevel.HEADING_1 })
    )

    // Parsear el HTML del capítulo
    const div = document.createElement('div')
    div.innerHTML = html

    Array.from(div.children).forEach((el) => {
      allParagraphs.push(...htmlElementToParagraphs(el))
    })
  })

  if (allParagraphs.length === 0) return

  const doc = new Document({
    sections: [{
      properties: {},
      children: allParagraphs,
    }],
  })

  const blob = await Packer.toBlob(doc)
  saveAs(blob, `${filename}.docx`)
}
