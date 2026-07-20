import React, { useState, useEffect, useRef } from 'react'
import TopBar        from './components/TopBar'
import Sidebar       from './components/Sidebar'
import EditorPanel   from './components/EditorPanel'
import AnalysisPanel from './components/AnalysisPanel'
import Dashboard     from './components/Dashboard'
import Settings      from './components/Settings'
import type { AnalysisResult } from './components/AnalysisPanel'
import type { Chapter }        from './components/Sidebar'
import type {
  Historia, CapituloData, Personaje, Lugar, Nota,
  EditorSettings, UserSettings,
} from './types'
import { defaultEditorSettings, defaultUserSettings } from './types'
import { exportToWord } from './utils/exportToWord'
import './style.css'

const API = 'http://localhost:8000/api'

// ─── Helpers localStorage (modo legacy) ─────────────────────────────────
const storageKey   = (id: number) => `narrativa_chapter_${id}`
const CHAPTERS_KEY = 'narrativa_chapters'
const nextId       = (chapters: Chapter[]) =>
  chapters.length === 0 ? 1 : Math.max(...chapters.map(c => c.id)) + 1

// ────────────────────────────────────────────────────────────────────────

export default function App() {

  // ── Vista ───────────────────────────────────────────────────────────
  // Controla qué pantalla se muestra: dashboard, editor o settings.
  const [vista,        setVista]        = useState<'dashboard' | 'editor' | 'settings'>('dashboard')
  const [vistaAnterior, setVistaAnterior] = useState<'dashboard' | 'editor'>('dashboard')

  // ── Preferencias del usuario ─────────────────────────────────────────
  const [editorSettings, setEditorSettings] = useState<EditorSettings>(() => {
    try {
      const saved = localStorage.getItem('editorSettings')
      return saved ? { ...defaultEditorSettings, ...JSON.parse(saved) } : defaultEditorSettings
    } catch { return defaultEditorSettings }
  })
  const [userSettings, setUserSettings] = useState<UserSettings>(() => {
    try {
      const saved = localStorage.getItem('userSettings')
      return saved ? { ...defaultUserSettings, ...JSON.parse(saved) } : defaultUserSettings
    } catch { return defaultUserSettings }
  })

  // ── Dashboard ───────────────────────────────────────────────────────
  const [historias,         setHistorias]         = useState<Historia[]>([])
  const [cargandoHistorias, setCargandoHistorias] = useState(false)

  // ── Historia/capítulo activo (modo DB) ──────────────────────────────
  // historiaActiva: objeto Historia completo de la historia abierta.
  // capituloActivo: capítulo con su contenido HTML listo para el editor.
  // cargandoCapitulo: muestra un loader mientras se busca en el backend.
  const [historiaActiva,   setHistoriaActiva]   = useState<Historia | null>(null)
  const [capituloActivo,   setCapituloActivo]   = useState<CapituloData | null>(null)
  const [cargandoCapitulo, setCargandoCapitulo] = useState(false)

  // ── Capítulos del sidebar ────────────────────────────────────────────
  // En modo DB: poblados desde el backend al abrir una historia.
  // En modo legacy: persisten en localStorage.
  const [chapters, setChapters] = useState<Chapter[]>(() => {
    const saved = localStorage.getItem(CHAPTERS_KEY)
    return saved ? JSON.parse(saved) : []
  })
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null)

  // ── Editor ───────────────────────────────────────────────────────────
  const [editorText, setEditorText] = useState('')
  const [wordCount,  setWordCount]  = useState(0)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Análisis ─────────────────────────────────────────────────────────
  const [analysisResult,     setAnalysisResult]     = useState<AnalysisResult | null>(null)
  const [fullAnalysisResult, setFullAnalysisResult] = useState<AnalysisResult | null>(null)
  const [isAnalyzing,        setIsAnalyzing]        = useState(false)
  const [isFullAnalyzing,    setIsFullAnalyzing]    = useState(false)
  const [analysisError,      setAnalysisError]      = useState<string | null>(null)

  // ── Modal de cierre ───────────────────────────────────────────────────
  const [showCloseModal, setShowCloseModal] = useState(false)

  // ── Entidades narrativas ──────────────────────────────────────────────
  const [personajes, setPersonajes] = useState<Personaje[]>([])
  const [lugares,    setLugares]    = useState<Lugar[]>([])
  const [notas,      setNotas]      = useState<Nota[]>([])

  // ── Persistencia de capítulos (solo modo legacy) ──────────────────────
  useEffect(() => {
    if (!historiaActiva) {
      localStorage.setItem(CHAPTERS_KEY, JSON.stringify(chapters))
    }
  }, [chapters, historiaActiva])

  // ── Carga de historias al montar ──────────────────────────────────────
  useEffect(() => {
    cargarHistorias()
  }, [])

  // ── Aplica preferencias visuales al DOM cuando cambian ───────────────
  // CSS vars para el editor: no necesitamos tocar EditorPanel.
  // La clase .light-theme en <html> activa el tema claro desde style.css.
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--editor-font-size', `${editorSettings.fontSize}px`)
    root.style.setProperty('--editor-max-width',  editorSettings.textWidth === 'wide' ? '900px' : '680px')
    if (editorSettings.theme === 'light') {
      root.classList.add('light-theme')
    } else {
      root.classList.remove('light-theme')
    }
  }, [editorSettings])

  // ══════════════════════════════════════════════════════════════════════
  // DASHBOARD
  // ══════════════════════════════════════════════════════════════════════

  const cargarHistorias = async () => {
    setCargandoHistorias(true)
    try {
      const res  = await fetch(`${API}/historias`)
      const data = await res.json()
      setHistorias(data)
    } catch {
      // silencioso — el dashboard mostrará la lista vacía
    } finally {
      setCargandoHistorias(false)
    }
  }

  // ── Guardar preferencias en localStorage ─────────────────────────────
  const saveSettings = (editor: EditorSettings, user: UserSettings) => {
    setEditorSettings(editor)
    setUserSettings(user)
    localStorage.setItem('editorSettings', JSON.stringify(editor))
    localStorage.setItem('userSettings',   JSON.stringify(user))
  }

  // ── Navegación hacia Settings y de vuelta ─────────────────────────────
  const abrirSettings = () => {
    setVistaAnterior(vista as 'dashboard' | 'editor')
    setVista('settings')
  }

  const cerrarSettings = () => {
    setVista(vistaAnterior)
  }

  const crearHistoria = async () => {
    try {
      const res  = await fetch(`${API}/historias`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ titulo: 'Nueva historia' }),
      })
      const nueva = await res.json()
      // El endpoint store no devuelve capitulos_count; lo agregamos manualmente.
      const nuevaConCount: Historia = { ...nueva, capitulos_count: 0 }
      setHistorias(prev => [nuevaConCount, ...prev])
      // Pasamos el objeto directamente para no depender del estado asincrónico.
      await abrirHistoria(nueva.id, nuevaConCount)
    } catch {
      // silencioso
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // ABRIR HISTORIA → carga capítulos y entidades desde la DB
  // ══════════════════════════════════════════════════════════════════════

  // historiaOverride se usa al llamar desde crearHistoria(), donde el estado
  // `historias` todavía no fue actualizado con el nuevo objeto.
  const abrirHistoria = async (historiaId: number, historiaOverride?: Historia) => {
    const historia = historiaOverride ?? historias.find(h => h.id === historiaId) ?? null

    setHistoriaActiva(historia)
    setVista('editor')
    setCargandoCapitulo(true)
    setCapituloActivo(null)
    setActiveChapter(null)
    setPersonajes([])
    setLugares([])
    setNotas([])
    setAnalysisResult(null)
    setFullAnalysisResult(null)
    setAnalysisError(null)

    try {
      // ── 1. Lista de capítulos (sin contenido HTML, respuesta liviana) ──
      const resLista = await fetch(`${API}/historias/${historiaId}/capitulos`)
      const lista    = await resLista.json()

      let capituloId: number

      if (lista.length === 0) {
        // ── 2a. Sin capítulos: crear el primero automáticamente ─────────
        const resCreate = await fetch(`${API}/historias/${historiaId}/capitulos`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ titulo: historia?.titulo ?? 'Capítulo 1' }),
        })
        const nuevo = await resCreate.json()
        capituloId  = nuevo.id
        setChapters([{ id: nuevo.id, title: nuevo.titulo, wordCount: 0 }])
      } else {
        // ── 2b. Poblar el sidebar con todos los capítulos ───────────────
        capituloId = lista[0].id
        setChapters(lista.map((c: any) => ({
          id:        c.id,
          title:     c.titulo,
          wordCount: c.numero_palabras,
        })))
      }

      // ── 3. Contenido completo del primer capítulo ─────────────────────
      // Hacemos esta llamada separada porque el index de capítulos omite
      // el campo `contenido` para que la respuesta sea más liviana.
      const resCap   = await fetch(`${API}/capitulos/${capituloId}`)
      const capitulo: CapituloData = await resCap.json()
      setCapituloActivo(capitulo)
      setActiveChapter({ id: capitulo.id, title: capitulo.titulo, wordCount: capitulo.numero_palabras })

      // ── 4. Entidades narrativas en paralelo ───────────────────────────
      const [resP, resL, resN] = await Promise.all([
        fetch(`${API}/historias/${historiaId}/personajes`),
        fetch(`${API}/historias/${historiaId}/lugares`),
        fetch(`${API}/historias/${historiaId}/notas`),
      ])
      setPersonajes(await resP.json())
      setLugares(await resL.json())
      setNotas(await resN.json())

    } catch {
      setAnalysisError('No se pudo cargar la historia. Verificá que el backend esté activo con: php artisan serve')
    } finally {
      setCargandoCapitulo(false)
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // EDITOR — autosave
  // ══════════════════════════════════════════════════════════════════════

  const handleContentChange = (text: string, html: string, count: number) => {
    if (!activeChapter) return
    setEditorText(text)
    setWordCount(count)

    // Si el autoguardado está desactivado, solo actualizamos el texto en memoria.
    if (!editorSettings.autoSave) return

    setSaveStatus('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)

    saveTimer.current = setTimeout(async () => {
      if (capituloActivo) {
        // Modo DB: guardar en el backend.
        // GuardarCapituloRequest requiere 'titulo', por eso lo enviamos siempre.
        try {
          await fetch(`${API}/capitulos/${capituloActivo.id}`, {
            method:  'PUT',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ titulo: capituloActivo.titulo, contenido: html }),
          })
          setChapters(prev =>
            prev.map(ch => ch.id === activeChapter.id ? { ...ch, wordCount: count } : ch)
          )
        } catch {
          setSaveStatus('idle')
          return
        }
      } else {
        // Modo legacy: guardar en localStorage
        localStorage.setItem(storageKey(activeChapter.id), html)
        setChapters(prev =>
          prev.map(ch => ch.id === activeChapter.id ? { ...ch, wordCount: count } : ch)
        )
      }
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    }, 1500)
  }

  // ── Seleccionar capítulo desde el sidebar ─────────────────────────────
  const handleSelectChapter = async (chapter: Chapter) => {
    setAnalysisResult(null)
    setAnalysisError(null)
    setSaveStatus('idle')

    if (historiaActiva) {
      // Modo DB: cargar el contenido completo del capítulo elegido
      setCargandoCapitulo(true)
      setCapituloActivo(null)
      setActiveChapter(null)
      try {
        const res      = await fetch(`${API}/capitulos/${chapter.id}`)
        const capitulo: CapituloData = await res.json()
        setCapituloActivo(capitulo)
        setActiveChapter({ id: capitulo.id, title: capitulo.titulo, wordCount: capitulo.numero_palabras })
      } catch {
        setAnalysisError('No se pudo cargar el capítulo.')
      } finally {
        setCargandoCapitulo(false)
      }
    } else {
      // Modo legacy
      setActiveChapter(chapter)
    }
  }

  // ── Nuevo capítulo ────────────────────────────────────────────────────
  const handleNewChapter = async () => {
    setAnalysisResult(null)
    setAnalysisError(null)

    if (historiaActiva) {
      // Modo DB: crear en el backend
      try {
        const titulo = `Capítulo ${chapters.length + 1}`
        const res    = await fetch(`${API}/historias/${historiaActiva.id}/capitulos`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ titulo }),
        })
        const nuevo: CapituloData = await res.json()
        const newChapter: Chapter = { id: nuevo.id, title: nuevo.titulo, wordCount: 0 }
        setChapters(prev => [...prev, newChapter])
        setCapituloActivo(nuevo)
        setActiveChapter(newChapter)
      } catch {
        setAnalysisError('No se pudo crear el capítulo.')
      }
    } else {
      // Modo legacy
      const newChapter: Chapter = {
        id:        nextId(chapters),
        title:     `Capítulo ${nextId(chapters)}`,
        wordCount: 0,
      }
      setChapters(prev => [...prev, newChapter])
      setActiveChapter(newChapter)
    }
  }

  // ── Cerrar editor → volver al dashboard ───────────────────────────────
  const handleCloseChapter = () => setShowCloseModal(true)

  const doClose = () => {
    setActiveChapter(null)
    setCapituloActivo(null)
    setHistoriaActiva(null)
    setPersonajes([])
    setLugares([])
    setNotas([])
    setChapters([])
    setAnalysisResult(null)
    setFullAnalysisResult(null)
    setAnalysisError(null)
    setWordCount(0)
    setEditorText('')
    setSaveStatus('idle')
    setShowCloseModal(false)
    setVista('dashboard')
    cargarHistorias()  // refresca el dashboard con el conteo actualizado
  }

  const handleSaveWordAndClose = async () => {
    await exportToWord(chapters, chapters.length === 1 ? chapters[0].title : 'mi-novela')
    doClose()
  }

  // ── Importar archivo ──────────────────────────────────────────────────
  // Modo DB (historiaActiva != null): crea el capítulo en la DB y guarda
  // el contenido vía PUT, luego setea capituloActivo para que el editor
  // lea desde la DB (igual que cualquier otro capítulo).
  // Modo legacy (historiaActiva == null): guarda en localStorage como antes.
  const handleImportFile = async (content: string, filename: string) => {
    const html = content.split(/\n\n+/)
      .map(para => `<p>${para.replace(/\n/g, '<br>')}</p>`).join('')
    const wc = content.trim() === '' ? 0 : content.trim().split(/\s+/).length

    setAnalysisResult(null); setFullAnalysisResult(null); setAnalysisError(null)

    if (historiaActiva) {
      // ── Modo DB ──────────────────────────────────────────────────────
      setCargandoCapitulo(true)
      setCapituloActivo(null)
      setActiveChapter(null)
      try {
        // 1. Crear el capítulo en la DB
        const resCreate = await fetch(`${API}/historias/${historiaActiva.id}/capitulos`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ titulo: filename }),
        })
        const nuevo = await resCreate.json()

        // 2. Guardar el contenido importado en ese capítulo
        await fetch(`${API}/capitulos/${nuevo.id}`, {
          method:  'PUT',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ titulo: filename, contenido: html }),
        })

        // 3. Cargar el capítulo completo desde la DB (con contenido)
        const resCap = await fetch(`${API}/capitulos/${nuevo.id}`)
        const capitulo = await resCap.json()

        setChapters(prev => [...prev, { id: capitulo.id, title: capitulo.titulo, wordCount: wc }])
        setCapituloActivo(capitulo)
        setActiveChapter({ id: capitulo.id, title: capitulo.titulo, wordCount: wc })
      } catch {
        setAnalysisError('No se pudo importar el archivo. Verificá que el backend esté activo.')
      } finally {
        setCargandoCapitulo(false)
      }
    } else {
      // ── Modo legacy ──────────────────────────────────────────────────
      const newId = nextId(chapters)
      localStorage.setItem(storageKey(newId), html)
      setChapters(prev => [...prev, { id: newId, title: filename, wordCount: wc }])
      setActiveChapter({ id: newId, title: filename, wordCount: wc })
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // ANÁLISIS
  // ══════════════════════════════════════════════════════════════════════

  const handleAnalyze = async () => {
    if (!editorText.trim()) return
    setIsAnalyzing(true); setAnalysisError(null)
    try {
      const res  = await fetch(`${API}/analizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editorText }),
      })
      const data = await res.json()
      setAnalysisResult(data.resultado)
    } catch {
      setAnalysisError('No se pudo conectar con el backend. Corre: php artisan serve')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleFullAnalysis = async () => {
    const fullText = chapters
      .map(ch => (localStorage.getItem(storageKey(ch.id)) || '').replace(/<[^>]+>/g, ' '))
      .join(' ')
    if (!fullText.trim()) return
    setIsFullAnalyzing(true)
    try {
      const res  = await fetch(`${API}/analizar`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: fullText }),
      })
      const data = await res.json()
      setFullAnalysisResult(data.resultado)
    } catch {
      setAnalysisError('No se pudo conectar con el backend.')
    } finally {
      setIsFullAnalyzing(false)
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // ENTIDADES NARRATIVAS
  // ══════════════════════════════════════════════════════════════════════

  const handleAddPersonaje = async (data: { nombre: string; rol: string; descripcion: string }) => {
    if (!historiaActiva) return
    try {
      const res = await fetch(`${API}/historias/${historiaActiva.id}/personajes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const personaje: Personaje = await res.json()
      setPersonajes(prev => [...prev, personaje].sort((a, b) => a.nombre.localeCompare(b.nombre)))
    } catch { /* silencioso */ }
  }

  const handleDeletePersonaje = async (id: number) => {
    try {
      await fetch(`${API}/personajes/${id}`, { method: 'DELETE' })
      setPersonajes(prev => prev.filter(p => p.id !== id))
    } catch { /* silencioso */ }
  }

  const handleAddLugar = async (data: { nombre: string; tipo: string; descripcion: string }) => {
    if (!historiaActiva) return
    try {
      const res = await fetch(`${API}/historias/${historiaActiva.id}/lugares`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const lugar: Lugar = await res.json()
      setLugares(prev => [...prev, lugar].sort((a, b) => a.nombre.localeCompare(b.nombre)))
    } catch { /* silencioso */ }
  }

  const handleDeleteLugar = async (id: number) => {
    try {
      await fetch(`${API}/lugares/${id}`, { method: 'DELETE' })
      setLugares(prev => prev.filter(l => l.id !== id))
    } catch { /* silencioso */ }
  }

  const handleAddNota = async (contenido: string) => {
    if (!historiaActiva) return
    try {
      const res = await fetch(`${API}/historias/${historiaActiva.id}/notas`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenido }),
      })
      const nota: Nota = await res.json()
      setNotas(prev => [nota, ...prev])
    } catch { /* silencioso */ }
  }

  const handleDeleteNota = async (id: number) => {
    try {
      await fetch(`${API}/notas/${id}`, { method: 'DELETE' })
      setNotas(prev => prev.filter(n => n.id !== id))
    } catch { /* silencioso */ }
  }

  // ══════════════════════════════════════════════════════════════════════
  // CONTENIDO INICIAL DEL EDITOR
  // Modo DB:     viene del capítulo cargado desde la base de datos.
  // Modo legacy: viene de localStorage.
  // ══════════════════════════════════════════════════════════════════════

  const initialContent = capituloActivo
    ? capituloActivo.contenido ?? ''
    : activeChapter
      ? localStorage.getItem(storageKey(activeChapter.id)) || ''
      : ''

  // ══════════════════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════════════════

  if (vista === 'settings') {
    return (
      <Settings
        editorSettings={editorSettings}
        userSettings={userSettings}
        onSave={saveSettings}
        onBack={cerrarSettings}
      />
    )
  }

  if (vista === 'dashboard') {
    return (
      <Dashboard
        historias={historias}
        cargando={cargandoHistorias}
        onCrear={crearHistoria}
        onAbrir={abrirHistoria}
        onSettings={abrirSettings}
      />
    )
  }

  return (
    <div className="app-layout">
      <TopBar
        title={activeChapter?.title ?? historiaActiva?.titulo ?? 'Narrativa'}
        saveStatus={saveStatus}
        onAnalyze={handleAnalyze}
        onExportPdf={() => window.print()}
        isAnalyzing={isAnalyzing}
        hasActiveChapter={activeChapter !== null}
        onCloseChapter={handleCloseChapter}
        onSettings={abrirSettings}
      />

      <div className="app-body">
        <Sidebar
          chapters={chapters}
          activeId={activeChapter?.id ?? -1}
          onSelect={handleSelectChapter}
          onNewChapter={handleNewChapter}
          onImportFile={handleImportFile}
          historiaId={historiaActiva?.id ?? null}
          personajes={personajes}
          lugares={lugares}
          notas={notas}
          onAddPersonaje={handleAddPersonaje}
          onDeletePersonaje={handleDeletePersonaje}
          onAddLugar={handleAddLugar}
          onDeleteLugar={handleDeleteLugar}
          onAddNota={handleAddNota}
          onDeleteNota={handleDeleteNota}
        />

        {cargandoCapitulo ? (
          <div className="editor-empty">
            <div className="editor-empty-icon">⏳</div>
            <p className="editor-empty-title">Cargando historia...</p>
          </div>
        ) : !activeChapter ? (
          <div className="editor-empty">
            <div className="editor-empty-icon">📖</div>
            <p className="editor-empty-title">
              {chapters.length === 0
                ? 'Crea un nuevo texto o importa un archivo para comenzar'
                : 'Selecciona un texto del panel izquierdo'}
            </p>
            <p className="editor-empty-desc">
              Todo tu trabajo se guarda automáticamente.
            </p>
          </div>
        ) : (
          <EditorPanel
            key={activeChapter.id}
            initialContent={initialContent}
            onContentChange={handleContentChange}
          />
        )}

        <AnalysisPanel
          result={analysisResult}
          wordCount={wordCount}
          analysisError={analysisError}
          onFullAnalysis={handleFullAnalysis}
          isFullAnalyzing={isFullAnalyzing}
          fullAnalysisResult={fullAnalysisResult}
          showWordCount={editorSettings.wordCount}
        />
      </div>

      {/* ── Modal de cierre ────────────────────────────────────── */}
      {showCloseModal && (
        <div className="modal-overlay" onClick={() => setShowCloseModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Cerrar historia</h2>
            <p className="modal-desc">
              {historiaActiva
                ? 'Tu trabajo está guardado automáticamente en la base de datos.'
                : 'Tu texto está guardado localmente. ¿Querés exportar una copia en Word antes de cerrar?'}
            </p>
            <div className="modal-actions">
              {!historiaActiva && (
                <button className="modal-btn modal-btn--primary" onClick={handleSaveWordAndClose}>
                  Guardar como Word y cerrar
                </button>
              )}
              <button className="modal-btn modal-btn--secondary" onClick={doClose}>
                Cerrar
              </button>
              <button className="modal-btn modal-btn--ghost" onClick={() => setShowCloseModal(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
