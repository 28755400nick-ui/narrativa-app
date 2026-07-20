import React, { useRef, useState } from 'react'
import mammoth from 'mammoth'
import type { Chapter, Personaje, Lugar, Nota } from '../types'

// Re-exportamos Chapter para no romper el import existente en App.tsx
export type { Chapter }

type Tab = 'capitulos' | 'personajes' | 'lugares' | 'notas'

interface Props {
  // ── Capítulos ──────────────────────────────────────────────
  chapters: Chapter[]
  activeId: number
  onSelect: (chapter: Chapter) => void
  onNewChapter: () => void
  onImportFile: (content: string, filename: string) => void
  // ── Entidades narrativas ───────────────────────────────────
  historiaId: number | null   // null = no hay historia conectada a la DB todavía
  personajes: Personaje[]
  lugares: Lugar[]
  notas: Nota[]
  onAddPersonaje: (data: { nombre: string; rol: string; descripcion: string }) => void
  onDeletePersonaje: (id: number) => void
  onAddLugar: (data: { nombre: string; tipo: string; descripcion: string }) => void
  onDeleteLugar: (id: number) => void
  onAddNota: (contenido: string) => void
  onDeleteNota: (id: number) => void
}

// ─── Formulario de personaje ─────────────────────────────────────────
function PersonajeForm({ onSave, onCancel }: {
  onSave: (data: { nombre: string; rol: string; descripcion: string }) => void
  onCancel: () => void
}) {
  const [nombre, setNombre]           = useState('')
  const [rol, setRol]                 = useState('')
  const [descripcion, setDescripcion] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nombre.trim()) return
    onSave({ nombre: nombre.trim(), rol: rol.trim(), descripcion: descripcion.trim() })
    setNombre(''); setRol(''); setDescripcion('')
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit}>
      <input className="entity-input" placeholder="Nombre *" value={nombre} onChange={e => setNombre(e.target.value)} autoFocus />
      <input className="entity-input" placeholder="Rol (protagonista, secundario…)" value={rol} onChange={e => setRol(e.target.value)} />
      <textarea className="entity-textarea" placeholder="Descripción breve" value={descripcion} onChange={e => setDescripcion(e.target.value)} rows={3} />
      <div className="entity-form-actions">
        <button type="submit" className="entity-btn entity-btn--save">Guardar</button>
        <button type="button" className="entity-btn entity-btn--cancel" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

// ─── Formulario de lugar ─────────────────────────────────────────────
function LugarForm({ onSave, onCancel }: {
  onSave: (data: { nombre: string; tipo: string; descripcion: string }) => void
  onCancel: () => void
}) {
  const [nombre, setNombre]           = useState('')
  const [tipo, setTipo]               = useState('')
  const [descripcion, setDescripcion] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nombre.trim()) return
    onSave({ nombre: nombre.trim(), tipo: tipo.trim(), descripcion: descripcion.trim() })
    setNombre(''); setTipo(''); setDescripcion('')
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit}>
      <input className="entity-input" placeholder="Nombre *" value={nombre} onChange={e => setNombre(e.target.value)} autoFocus />
      <input className="entity-input" placeholder="Tipo (ciudad, edificio, región…)" value={tipo} onChange={e => setTipo(e.target.value)} />
      <textarea className="entity-textarea" placeholder="Descripción breve" value={descripcion} onChange={e => setDescripcion(e.target.value)} rows={3} />
      <div className="entity-form-actions">
        <button type="submit" className="entity-btn entity-btn--save">Guardar</button>
        <button type="button" className="entity-btn entity-btn--cancel" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

// ─── Formulario de nota ──────────────────────────────────────────────
function NotaForm({ onSave, onCancel }: {
  onSave: (contenido: string) => void
  onCancel: () => void
}) {
  const [contenido, setContenido] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!contenido.trim()) return
    onSave(contenido.trim())
    setContenido('')
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit}>
      <textarea className="entity-textarea" placeholder="Escribe tu nota…" value={contenido} onChange={e => setContenido(e.target.value)} rows={4} autoFocus />
      <div className="entity-form-actions">
        <button type="submit" className="entity-btn entity-btn--save">Guardar</button>
        <button type="button" className="entity-btn entity-btn--cancel" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

// ─── Mensaje cuando no hay historia conectada ─────────────────────────
function SinHistoria({ label }: { label: string }) {
  return (
    <p className="entity-empty-msg">
      Conecta una historia para gestionar {label}.
    </p>
  )
}

// ─── Componente principal ────────────────────────────────────────────
export default function Sidebar({
  chapters, activeId, onSelect, onNewChapter, onImportFile,
  historiaId, personajes, lugares, notas,
  onAddPersonaje, onDeletePersonaje,
  onAddLugar, onDeleteLugar,
  onAddNota, onDeleteNota,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [tab, setTab]                   = useState<Tab>('capitulos')
  const [showPersonajeForm, setShowPersonajeForm] = useState(false)
  const [showLugarForm, setShowLugarForm]         = useState(false)
  const [showNotaForm, setShowNotaForm]           = useState(false)

  // ── Importación de archivos ──────────────────────────────────────
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const filename = file.name.replace(/\.[^.]+$/, '')
    if (file.name.endsWith('.docx')) {
      const arrayBuffer = await file.arrayBuffer()
      const result = await mammoth.extractRawText({ arrayBuffer })
      onImportFile(result.value, filename)
    } else {
      const reader = new FileReader()
      reader.onload = (event) => onImportFile(event.target?.result as string, filename)
      reader.readAsText(file, 'UTF-8')
    }
    e.target.value = ''
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'capitulos',  label: 'Cap.' },
    { key: 'personajes', label: 'Pers.' },
    { key: 'lugares',    label: 'Lug.' },
    { key: 'notas',      label: 'Notas' },
  ]

  return (
    <aside className="sidebar">

      {/* ── Pestañas ────────────────────────────────────────── */}
      <div className="sidebar-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`sidebar-tab ${tab === t.key ? 'sidebar-tab--active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Capítulos ───────────────────────────────────────── */}
      {tab === 'capitulos' && (
        <>
          <button className="btn-new-chapter" onClick={onNewChapter}>+ Nuevo texto</button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,text/plain,.md,text/markdown,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <button className="btn-import" onClick={() => fileInputRef.current?.click()}>
            ↑ Importar archivo
          </button>
          <nav className="chapter-list">
            {chapters.map(chapter => (
              <button
                key={chapter.id}
                className={`chapter-item ${chapter.id === activeId ? 'chapter-item--active' : ''}`}
                onClick={() => onSelect(chapter)}
              >
                <span className="chapter-title">{chapter.title}</span>
                <span className="chapter-words">{chapter.wordCount.toLocaleString('es')} palabras</span>
              </button>
            ))}
          </nav>
        </>
      )}

      {/* ── Personajes ──────────────────────────────────────── */}
      {tab === 'personajes' && (
        <div className="entity-section">
          {!historiaId ? <SinHistoria label="personajes" /> : (
            <>
              <button className="entity-add-btn" onClick={() => setShowPersonajeForm(v => !v)}>
                {showPersonajeForm ? '✕ Cancelar' : '+ Agregar personaje'}
              </button>
              {showPersonajeForm && (
                <PersonajeForm
                  onSave={(data) => { onAddPersonaje(data); setShowPersonajeForm(false) }}
                  onCancel={() => setShowPersonajeForm(false)}
                />
              )}
              {personajes.length === 0 && !showPersonajeForm && (
                <p className="entity-empty-msg">Aún no hay personajes.</p>
              )}
              {personajes.map(p => (
                <div key={p.id} className="entity-card">
                  <div className="entity-card-header">
                    <span className="entity-name">{p.nombre}</span>
                    <button className="entity-delete-btn" onClick={() => onDeletePersonaje(p.id)} title="Eliminar">✕</button>
                  </div>
                  {p.rol && <span className="entity-tag">{p.rol}</span>}
                  {p.descripcion && <p className="entity-desc">{p.descripcion}</p>}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* ── Lugares ─────────────────────────────────────────── */}
      {tab === 'lugares' && (
        <div className="entity-section">
          {!historiaId ? <SinHistoria label="lugares" /> : (
            <>
              <button className="entity-add-btn" onClick={() => setShowLugarForm(v => !v)}>
                {showLugarForm ? '✕ Cancelar' : '+ Agregar lugar'}
              </button>
              {showLugarForm && (
                <LugarForm
                  onSave={(data) => { onAddLugar(data); setShowLugarForm(false) }}
                  onCancel={() => setShowLugarForm(false)}
                />
              )}
              {lugares.length === 0 && !showLugarForm && (
                <p className="entity-empty-msg">Aún no hay lugares.</p>
              )}
              {lugares.map(l => (
                <div key={l.id} className="entity-card">
                  <div className="entity-card-header">
                    <span className="entity-name">{l.nombre}</span>
                    <button className="entity-delete-btn" onClick={() => onDeleteLugar(l.id)} title="Eliminar">✕</button>
                  </div>
                  {l.tipo && <span className="entity-tag">{l.tipo}</span>}
                  {l.descripcion && <p className="entity-desc">{l.descripcion}</p>}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* ── Notas ───────────────────────────────────────────── */}
      {tab === 'notas' && (
        <div className="entity-section">
          {!historiaId ? <SinHistoria label="notas" /> : (
            <>
              <button className="entity-add-btn" onClick={() => setShowNotaForm(v => !v)}>
                {showNotaForm ? '✕ Cancelar' : '+ Agregar nota'}
              </button>
              {showNotaForm && (
                <NotaForm
                  onSave={(contenido) => { onAddNota(contenido); setShowNotaForm(false) }}
                  onCancel={() => setShowNotaForm(false)}
                />
              )}
              {notas.length === 0 && !showNotaForm && (
                <p className="entity-empty-msg">Aún no hay notas.</p>
              )}
              {notas.map(n => (
                <div key={n.id} className="entity-card">
                  <div className="entity-card-header">
                    <span className="entity-date">{new Date(n.created_at).toLocaleDateString('es')}</span>
                    <button className="entity-delete-btn" onClick={() => onDeleteNota(n.id)} title="Eliminar">✕</button>
                  </div>
                  <p className="entity-desc">{n.contenido}</p>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </aside>
  )
}
