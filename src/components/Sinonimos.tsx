import React, { useState } from 'react'

// Datamuse API — gratuita, sin key, sin registro.
// Usamos v=es para vocabulario español (cobertura parcial).
// Para inglés la cobertura es completa.
const DATAMUSE = 'https://api.datamuse.com/words'

interface WordEntry {
  word:  string
  score: number
}

async function fetchWords(rel: 'syn' | 'ant', query: string): Promise<string[]> {
  const res = await fetch(`${DATAMUSE}?rel_${rel}=${encodeURIComponent(query)}&v=es&max=20`)
  if (!res.ok) return []
  const data: WordEntry[] = await res.json()
  return data.map(e => e.word)
}

export default function Sinonimos() {
  const [query,     setQuery]     = useState('')
  const [sinonimos, setSinonimos] = useState<string[]>([])
  const [antonimos, setAntonimos] = useState<string[]>([])
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState<string | null>(null)
  const [searched,  setSearched]  = useState(false)

  const buscar = async () => {
    const palabra = query.trim()
    if (!palabra) return
    setLoading(true)
    setError(null)
    setSinonimos([])
    setAntonimos([])
    try {
      const [syn, ant] = await Promise.all([
        fetchWords('syn', palabra),
        fetchWords('ant', palabra),
      ])
      setSinonimos(syn)
      setAntonimos(ant)
      setSearched(true)
    } catch {
      setError('No se pudo conectar con la API de sinónimos.')
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') buscar()
  }

  return (
    <div className="sinonimos-panel">
      {/* ── Buscador ──────────────────────────────────────────── */}
      <div className="sinonimos-search">
        <input
          className="sinonimos-input"
          type="text"
          placeholder="Escribe una palabra…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
        />
        <button
          className="sinonimos-btn"
          onClick={buscar}
          disabled={loading || !query.trim()}
        >
          {loading ? '…' : 'Buscar'}
        </button>
      </div>

      <p className="sinonimos-hint">
        Usa palabras en español o inglés (Datamuse API).
      </p>

      {/* ── Error ─────────────────────────────────────────────── */}
      {error && <p className="sinonimos-error">⚠ {error}</p>}

      {/* ── Resultados ────────────────────────────────────────── */}
      {searched && !loading && (
        <div className="sinonimos-results">

          <div className="sinonimos-group">
            <span className="sinonimos-group-label">Sinónimos</span>
            {sinonimos.length === 0
              ? <p className="sinonimos-empty">Sin resultados.</p>
              : <div className="sinonimos-chips">
                  {sinonimos.map(w => (
                    <button
                      key={w}
                      className="sinonimos-chip"
                      onClick={() => setQuery(w)}
                      title="Buscar esta palabra"
                    >
                      {w}
                    </button>
                  ))}
                </div>
            }
          </div>

          <div className="sinonimos-group">
            <span className="sinonimos-group-label">Antónimos</span>
            {antonimos.length === 0
              ? <p className="sinonimos-empty">Sin resultados.</p>
              : <div className="sinonimos-chips">
                  {antonimos.map(w => (
                    <button
                      key={w}
                      className="sinonimos-chip sinonimos-chip--ant"
                      onClick={() => setQuery(w)}
                      title="Buscar esta palabra"
                    >
                      {w}
                    </button>
                  ))}
                </div>
            }
          </div>

        </div>
      )}
    </div>
  )
}
