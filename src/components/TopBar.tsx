import React from 'react'

// Estado del auto-guardado que se muestra en la topbar
type SaveStatus = 'idle' | 'saving' | 'saved'

interface Props {
  title: string
  saveStatus: SaveStatus
  onAnalyze: () => void
  onExportPdf: () => void
  isAnalyzing: boolean
  hasActiveChapter: boolean
  onCloseChapter: () => void
  onSettings?: () => void
}

export default function TopBar({ title, saveStatus, onAnalyze, onExportPdf, isAnalyzing, hasActiveChapter, onCloseChapter, onSettings }: Props) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-logo">📖</span>
        <span className="topbar-brand">Narrativa</span>
      </div>

      <div className="topbar-center">
        <span className="topbar-title">{title}</span>
      </div>

      <div className="topbar-right">
        <span className={`save-status save-status--${saveStatus}`}>
          {saveStatus === 'saving' && '● Guardando...'}
          {saveStatus === 'saved'  && '✓ Guardado'}
        </span>

        {hasActiveChapter && (
          <button className="btn-close-chapter" onClick={onCloseChapter} title="Cerrar capítulo (queda guardado localmente)">
            Cerrar
          </button>
        )}
        {onSettings && (
          <button className="btn-settings" onClick={onSettings} title="Configuración">
            ⚙
          </button>
        )}
        <button className="btn-pdf" onClick={onExportPdf} title="Exportar como PDF">
          PDF
        </button>
        <button
          className="btn-analyze"
          onClick={onAnalyze}
          disabled={isAnalyzing || !hasActiveChapter}
        >
          {isAnalyzing ? 'Analizando...' : 'Analizar'}
        </button>
      </div>
    </header>
  )
}
