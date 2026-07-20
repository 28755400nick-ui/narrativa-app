import React, { useState, useEffect, useRef } from 'react'

// ─── Tipos de la API de Wiktionary ──────────────────────────────────
// Wiktionary devuelve un objeto donde cada clave es un idioma ("es", "en", etc.)
// Dentro de cada idioma hay una lista de significados con sus definiciones.
interface WiktionaryDefinition {
  definition: string        // puede contener HTML, lo limpiamos antes de mostrar
  examples?: string[]
  synonyms?: Array<{ word: string }>
  antonyms?: Array<{ word: string }>
}

interface WiktionaryMeaning {
  partOfSpeech: string
  definitions: WiktionaryDefinition[]
}

// Lo que usamos internamente después de limpiar la respuesta
interface ApiResult {
  word: string
  meanings: WiktionaryMeaning[]
}

// Limpia etiquetas HTML que Wiktionary incluye en las definiciones
function stripHtml(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || ''
}

// ─── Tipos del glosario personal ────────────────────────────────────
export interface DictEntry {
  id: number
  term: string
  definition: string
  category: 'personaje' | 'lugar' | 'término'
}

const STORAGE_KEY = 'narrativa_dictionary'

const CATEGORY_LABELS = {
  personaje: { label: 'Personaje', color: '#c084fc' },
  lugar:     { label: 'Lugar',     color: '#34d399' },
  término:   { label: 'Término',   color: '#fbbf24' },
}

const PART_OF_SPEECH_ES: Record<string, string> = {
  noun: 'sustantivo', verb: 'verbo', adjective: 'adjetivo',
  adverb: 'adverbio', pronoun: 'pronombre', preposition: 'preposición',
  conjunction: 'conjunción', interjection: 'interjección',
}

// ─── Componente principal ────────────────────────────────────────────
export default function Dictionary() {
  const [tab, setTab] = useState<'buscar' | 'mis-terminos'>('buscar')

  // Estado de búsqueda en API
  const [query, setQuery]         = useState('')
  const [apiResult, setApiResult] = useState<ApiResult | null>(null)
  const [isFetching, setIsFetching] = useState(false)
  const [apiError, setApiError]   = useState<string | null>(null)
  const [showSynonyms, setShowSynonyms] = useState(false)
  const [showAntonyms, setShowAntonyms] = useState(false)

  // Estado del glosario personal
  const [entries, setEntries] = useState<DictEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  })
  const [glossarySearch, setGlossarySearch] = useState('')
  const [saveForm, setSaveForm] = useState<{ visible: boolean; definition: string; category: DictEntry['category'] }>({
    visible: false, definition: '', category: 'término',
  })

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }, [entries])

  // ── Buscar en API con debounce de 700ms ──────────────────────────
  const handleQueryChange = (value: string) => {
    setQuery(value)
    setApiResult(null)
    setApiError(null)
    setShowSynonyms(false)
    setShowAntonyms(false)

    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    if (!value.trim() || value.trim().length < 2) return

    debounceTimer.current = setTimeout(() => fetchWord(value.trim()), 700)
  }

  const fetchWord = async (word: string) => {
    setIsFetching(true)
    setApiError(null)
    try {
      // Wiktionary en inglés contiene entradas de palabras en español bajo la clave "es"
      const res = await fetch(
        `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word.toLowerCase())}`
      )
      if (res.status === 404) {
        setApiError('Palabra no encontrada. Prueba el infinitivo o una forma diferente.')
        setApiResult(null)
        return
      }
      if (!res.ok) {
        setApiError('Error al consultar el diccionario.')
        setApiResult(null)
        return
      }

      const data: Record<string, WiktionaryMeaning[]> = await res.json()

      // Tomamos las definiciones en español ("es")
      const spanishMeanings = data['es']
      if (!spanishMeanings || spanishMeanings.length === 0) {
        setApiError('No se encontraron definiciones en español para esta palabra.')
        setApiResult(null)
        return
      }

      // Limpiamos el HTML que trae Wiktionary en los textos
      const cleaned: WiktionaryMeaning[] = spanishMeanings.map((m) => ({
        partOfSpeech: m.partOfSpeech,
        definitions: m.definitions.map((d) => ({
          definition: stripHtml(d.definition),
          examples: d.examples?.map(stripHtml),
          synonyms: d.synonyms,
          antonyms: d.antonyms,
        })),
      }))

      setApiResult({ word, meanings: cleaned })
    } catch {
      setApiError('Sin conexión. Verifica tu internet.')
    } finally {
      setIsFetching(false)
    }
  }

  // Wiktionary guarda sinónimos/antónimos como { word: string }[]
  const allSynonyms = apiResult
    ? [...new Set(apiResult.meanings.flatMap((m) =>
        m.definitions.flatMap((d) => (d.synonyms ?? []).map((s) => s.word))
      ))]
    : []
  const allAntonyms = apiResult
    ? [...new Set(apiResult.meanings.flatMap((m) =>
        m.definitions.flatMap((d) => (d.antonyms ?? []).map((a) => a.word))
      ))]
    : []

  // ── Guardar en glosario personal ────────────────────────────────
  const handleOpenSaveForm = (definition: string) => {
    setSaveForm({ visible: true, definition, category: 'término' })
  }

  const handleSaveToGlossary = () => {
    if (!apiResult || !saveForm.definition.trim()) return
    const newEntry: DictEntry = {
      id: Date.now(),
      term: apiResult.word,
      definition: saveForm.definition,
      category: saveForm.category,
    }
    setEntries((prev) => [newEntry, ...prev])
    setSaveForm({ visible: false, definition: '', category: 'término' })
  }

  const handleDeleteEntry = (id: number) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  const filteredEntries = entries.filter(
    (e) =>
      e.term.toLowerCase().includes(glossarySearch.toLowerCase()) ||
      e.definition.toLowerCase().includes(glossarySearch.toLowerCase())
  )

  // ─────────────────────────────────────────────────────────────────
  return (
    <div className="dictionary">

      {/* Sub-pestañas: Buscar | Mis términos */}
      <div className="dict-tabs">
        <button
          className={`dict-tab ${tab === 'buscar' ? 'dict-tab--active' : ''}`}
          onClick={() => setTab('buscar')}
        >Buscar</button>
        <button
          className={`dict-tab ${tab === 'mis-terminos' ? 'dict-tab--active' : ''}`}
          onClick={() => setTab('mis-terminos')}
        >Mis términos {entries.length > 0 && <span className="dict-count">{entries.length}</span>}</button>
      </div>

      {/* ── Pestaña: Buscar ───────────────────────────────────────── */}
      {tab === 'buscar' && (
        <div className="dict-lookup">
          <input
            className="dict-search"
            type="text"
            placeholder="Escribe una palabra..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            autoFocus
          />

          {isFetching && (
            <p className="dict-status">Buscando...</p>
          )}

          {apiError && !isFetching && (
            <p className="dict-error">{apiError}</p>
          )}

          {apiResult && !isFetching && (
            <div className="dict-result">
              <p className="dict-result-word">{apiResult.word}</p>

              {/* Significados */}
              {apiResult.meanings.map((meaning, i) => (
                <div key={i} className="dict-meaning">
                  <span className="dict-pos">
                    {PART_OF_SPEECH_ES[meaning.partOfSpeech] ?? meaning.partOfSpeech}
                  </span>
                  {meaning.definitions.slice(0, 2).map((def, j) => (
                    <div key={j} className="dict-def-block">
                      <p className="dict-def-text">{def.definition}</p>
                      {def.examples && def.examples[0] && (
                        <p className="dict-def-example">"{def.examples[0]}"</p>
                      )}
                      {/* Botón para guardar esta definición en el glosario */}
                      <button
                        className="dict-btn-use"
                        onClick={() => handleOpenSaveForm(def.definition)}
                      >
                        + Guardar en mis términos
                      </button>
                    </div>
                  ))}
                </div>
              ))}

              {/* Formulario de guardado */}
              {saveForm.visible && (
                <div className="dict-save-form">
                  <p className="dict-save-label">Guardar "{apiResult.word}" como:</p>
                  <select
                    className="dict-input dict-select"
                    value={saveForm.category}
                    onChange={(e) => setSaveForm({ ...saveForm, category: e.target.value as DictEntry['category'] })}
                  >
                    <option value="personaje">Personaje</option>
                    <option value="lugar">Lugar</option>
                    <option value="término">Término / Concepto</option>
                  </select>
                  <textarea
                    className="dict-input dict-textarea"
                    rows={2}
                    value={saveForm.definition}
                    onChange={(e) => setSaveForm({ ...saveForm, definition: e.target.value })}
                  />
                  <div className="dict-save-actions">
                    <button className="dict-btn-save" onClick={handleSaveToGlossary}>Guardar</button>
                    <button className="dict-btn-cancel" onClick={() => setSaveForm({ ...saveForm, visible: false })}>Cancelar</button>
                  </div>
                </div>
              )}

              {/* Sinónimos (opcional) */}
              {allSynonyms.length > 0 && (
                <div className="dict-extras">
                  <button
                    className="dict-extras-toggle"
                    onClick={() => setShowSynonyms((v) => !v)}
                  >
                    Sinónimos ({allSynonyms.length}) {showSynonyms ? '▾' : '▸'}
                  </button>
                  {showSynonyms && (
                    <div className="dict-tags">
                      {allSynonyms.slice(0, 12).map((s) => (
                        <button
                          key={s}
                          className="dict-tag dict-tag--syn"
                          onClick={() => handleQueryChange(s)}
                          title={`Buscar "${s}"`}
                        >{s}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Antónimos (opcional) */}
              {allAntonyms.length > 0 && (
                <div className="dict-extras">
                  <button
                    className="dict-extras-toggle"
                    onClick={() => setShowAntonyms((v) => !v)}
                  >
                    Antónimos ({allAntonyms.length}) {showAntonyms ? '▾' : '▸'}
                  </button>
                  {showAntonyms && (
                    <div className="dict-tags">
                      {allAntonyms.slice(0, 12).map((a) => (
                        <button
                          key={a}
                          className="dict-tag dict-tag--ant"
                          onClick={() => handleQueryChange(a)}
                          title={`Buscar "${a}"`}
                        >{a}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Pestaña: Mis términos ─────────────────────────────────── */}
      {tab === 'mis-terminos' && (
        <div className="dict-glossary">
          <input
            className="dict-search"
            type="text"
            placeholder="Buscar en mis términos..."
            value={glossarySearch}
            onChange={(e) => setGlossarySearch(e.target.value)}
          />

          {filteredEntries.length === 0 && (
            <div className="dict-empty">
              {entries.length === 0
                ? 'Busca una palabra y guárdala desde la pestaña Buscar.'
                : 'Sin resultados.'}
            </div>
          )}

          <ul className="dict-list">
            {filteredEntries.map((entry) => {
              const cat = CATEGORY_LABELS[entry.category]
              return (
                <li key={entry.id} className="dict-entry">
                  <div className="dict-entry-header">
                    <span className="dict-term">{entry.term}</span>
                    <span className="dict-category" style={{ color: cat.color }}>{cat.label}</span>
                  </div>
                  <p className="dict-definition">{entry.definition}</p>
                  <button
                    className="dict-btn-delete"
                    onClick={() => handleDeleteEntry(entry.id)}
                    title="Eliminar"
                  >✕</button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
