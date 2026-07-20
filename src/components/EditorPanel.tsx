import React from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

interface Props {
  // initialContent: HTML guardado en localStorage (puede estar vacío)
  initialContent: string
  onContentChange: (text: string, html: string, wordCount: number) => void
}

export default function EditorPanel({ initialContent, onContentChange }: Props) {
  const editor = useEditor({
    extensions: [StarterKit],
    // Cargamos el HTML guardado, o un párrafo vacío si no hay nada
    content: initialContent || '<p></p>',
    editorProps: {
      attributes: { class: 'editor-content' },
    },
    onUpdate: ({ editor }) => {
      const text      = editor.getText()
      const html      = editor.getHTML()
      const wordCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).length
      onContentChange(text, html, wordCount)
    },
  })

  if (!editor) return null

  return (
    <div className="editor-panel">
      <div className="editor-toolbar">
        <button
          className={`toolbar-btn ${editor.isActive('bold') ? 'toolbar-btn--active' : ''}`}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Negrita"
        >B</button>
        <button
          className={`toolbar-btn toolbar-btn--italic ${editor.isActive('italic') ? 'toolbar-btn--active' : ''}`}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Cursiva"
        >I</button>
        <div className="toolbar-separator" />
        <button
          className={`toolbar-btn ${editor.isActive('heading', { level: 1 }) ? 'toolbar-btn--active' : ''}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          title="Título 1"
        >H1</button>
        <button
          className={`toolbar-btn ${editor.isActive('heading', { level: 2 }) ? 'toolbar-btn--active' : ''}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Título 2"
        >H2</button>
        <div className="toolbar-separator" />
        <button
          className={`toolbar-btn ${editor.isActive('bulletList') ? 'toolbar-btn--active' : ''}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Lista"
        >☰</button>
      </div>

      {/* id="print-area" es el único bloque que el CSS de impresión va a mostrar */}
      <div className="editor-area" id="print-area">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
