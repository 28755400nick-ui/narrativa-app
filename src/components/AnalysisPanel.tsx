import React, { useState } from 'react'
import Dictionary    from './Dictionary'
import Sinonimos     from './Sinonimos'
import IAPlayground  from './IA/IAPlayground'

export interface AnalysisResult {
  word_count: number
  repeticiones: Record<string, number>
  advertencias: string[]
  gramatica: unknown[]
  personajes: unknown[]
  incoherencias: unknown[]
}

interface Props {
  result: AnalysisResult | null
  wordCount: number
  dailyGoal?: number
  analysisError: string | null
  onFullAnalysis: () => void
  isFullAnalyzing: boolean
  fullAnalysisResult: AnalysisResult | null
  showWordCount?: boolean
}

export default function AnalysisPanel({
  result,
  wordCount,
  dailyGoal = 1000,
  analysisError,
  onFullAnalysis,
  isFullAnalyzing,
  fullAnalysisResult,
  showWordCount = true,
}: Props) {
  const [activeTab, setActiveTab] = useState<'analisis' | 'diccionario' | 'sinonimos' | 'ia'>('analisis')
  const [openSections, setOpenSections] = useState({
    repeticiones: true,
    advertencias: true,
    fullBook: false,
  })

  const toggle = (key: keyof typeof openSections) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))

  const progress           = Math.min((wordCount / dailyGoal) * 100, 100)
  const repeticionEntries  = result ? Object.entries(result.repeticiones) : []
  const fullRepEntries     = fullAnalysisResult ? Object.entries(fullAnalysisResult.repeticiones) : []

  return (
    <aside className="analysis-panel">
      {/* Pestañas */}
      <div className="panel-tabs">
        <button
          className={`panel-tab ${activeTab === 'analisis' ? 'panel-tab--active' : ''}`}
          onClick={() => setActiveTab('analisis')}
        >
          Análisis
        </button>
        <button
          className={`panel-tab ${activeTab === 'diccionario' ? 'panel-tab--active' : ''}`}
          onClick={() => setActiveTab('diccionario')}
        >
          Diccionario
        </button>
        <button
          className={`panel-tab ${activeTab === 'sinonimos' ? 'panel-tab--active' : ''}`}
          onClick={() => setActiveTab('sinonimos')}
        >
          Sin/Ant
        </button>
        <button
          className={`panel-tab ${activeTab === 'ia' ? 'panel-tab--active' : ''}`}
          onClick={() => setActiveTab('ia')}
        >
          IA
        </button>
      </div>

      <div className="analysis-body">
        {/* ── Pestaña Diccionario ──────────────────────────────────── */}
        {activeTab === 'diccionario' && <Dictionary />}

        {/* ── Pestaña Sinónimos / Antónimos ────────────────────────── */}
        {activeTab === 'sinonimos' && <Sinonimos />}

        {/* ── Pestaña IA Narrativa ──────────────────────────────────── */}
        {activeTab === 'ia' && <IAPlayground />}

        {activeTab === 'analisis' && <>

        {/* Error de conexión con el backend */}
        {analysisError && (
          <div className="analysis-error">
            ⚠ {analysisError}
          </div>
        )}

        {/* ── Estado vacío ────────────────────────────────────────── */}
        {!result && (
          <div className="analysis-empty">
            <div className="analysis-empty-icon">🔍</div>
            <p className="analysis-empty-title">
              Presiona <strong>Analizar</strong> para revisar tu texto
            </p>
            <p className="analysis-empty-desc">
              Detectaremos repeticiones, errores y sugerencias de estilo
              para mejorar tu narrativa.
            </p>
          </div>
        )}

        {/* ── Resultados del análisis actual ──────────────────────── */}
        {result && (
          <div className="analysis-results">
            <div className="analysis-section">
              <span className="analysis-section-label">Palabras</span>
              <span className="analysis-badge">{result.word_count.toLocaleString('es')}</span>
            </div>

            <div className="analysis-section">
              <button className="analysis-section-toggle" onClick={() => toggle('repeticiones')}>
                <span>Repeticiones</span>
                <span>{openSections.repeticiones ? '▾' : '▸'}</span>
              </button>
              {openSections.repeticiones && (
                <ul className="analysis-list">
                  {repeticionEntries.length === 0
                    ? <li className="analysis-list-empty">Sin repeticiones detectadas.</li>
                    : repeticionEntries.map(([word, count]) => (
                        <li key={word} className="analysis-list-item">
                          <span className="analysis-word">"{word}"</span>
                          <span className="analysis-count">{count}x</span>
                        </li>
                      ))
                  }
                </ul>
              )}
            </div>

            <div className="analysis-section">
              <button className="analysis-section-toggle" onClick={() => toggle('advertencias')}>
                <span>Advertencias</span>
                <span>{openSections.advertencias ? '▾' : '▸'}</span>
              </button>
              {openSections.advertencias && (
                <ul className="analysis-list">
                  {result.advertencias.length === 0
                    ? <li className="analysis-list-empty">Sin advertencias.</li>
                    : result.advertencias.map((adv, i) => (
                        <li key={i} className="analysis-list-item analysis-list-item--warning">
                          ⚠ {adv}
                        </li>
                      ))
                  }
                </ul>
              )}
            </div>

            <div className="analysis-section">
              <span className="analysis-section-label analysis-section-label--muted">
                Gramática — próximamente
              </span>
            </div>
          </div>
        )}

        {/* ── Análisis completo del libro (opcional) ──────────────── */}
        <div className="full-analysis-block">
          <button className="analysis-section-toggle" onClick={() => toggle('fullBook')}>
            <span className="analysis-section-label" style={{ textTransform: 'none', fontSize: '12px' }}>
              📚 Análisis completo del libro
            </span>
            <span>{openSections.fullBook ? '▾' : '▸'}</span>
          </button>

          {openSections.fullBook && (
            <div className="full-analysis-content">
              <p className="analysis-empty-desc" style={{ marginBottom: '10px' }}>
                Analiza todo el texto importado en busca de inconsistencias
                narrativas, personajes y repeticiones globales.
              </p>
              <button
                className="btn-full-analysis"
                onClick={onFullAnalysis}
                disabled={isFullAnalyzing}
              >
                {isFullAnalyzing ? 'Analizando libro...' : 'Analizar libro completo'}
              </button>

              {fullAnalysisResult && (
                <div className="analysis-results" style={{ marginTop: '12px' }}>
                  <div className="analysis-section">
                    <span className="analysis-section-label">Total palabras</span>
                    <span className="analysis-badge">
                      {fullAnalysisResult.word_count.toLocaleString('es')}
                    </span>
                  </div>

                  {fullRepEntries.length > 0 && (
                    <div className="analysis-section">
                      <span className="analysis-section-label">Repeticiones globales</span>
                      <ul className="analysis-list">
                        {fullRepEntries.map(([word, count]) => (
                          <li key={word} className="analysis-list-item">
                            <span className="analysis-word">"{word}"</span>
                            <span className="analysis-count">{count}x</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {fullAnalysisResult.advertencias.length > 0 && (
                    <div className="analysis-section">
                      <span className="analysis-section-label">Advertencias</span>
                      <ul className="analysis-list">
                        {fullAnalysisResult.advertencias.map((adv, i) => (
                          <li key={i} className="analysis-list-item analysis-list-item--warning">
                            ⚠ {adv}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="analysis-section">
                    <span className="analysis-section-label analysis-section-label--muted">
                      Detección de incoherencias narrativas — próximamente
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        </>}
      </div>

      {/* ── Progreso diario (ocultable desde configuración) ─────────── */}
      {showWordCount && (
        <div className="analysis-footer">
          <div className="progress-label">
            <span>Progreso diario</span>
            <span>{wordCount.toLocaleString('es')} / {dailyGoal.toLocaleString('es')} palabras</span>
          </div>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
    </aside>
  )
}
