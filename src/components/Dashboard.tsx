import React from 'react'
import type { Historia } from '../types'

interface Props {
  historias: Historia[]
  cargando: boolean
  onCrear: () => void
  onAbrir: (id: number) => void
  onSettings: () => void
}

export default function Dashboard({ historias, cargando, onCrear, onAbrir, onSettings }: Props) {
  return (
    <div className="dashboard">

      {/* ── Topbar del dashboard ─────────────────────────────── */}
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-left">
          <span className="topbar-logo">📖</span>
          <span className="topbar-brand">Narrativa</span>
        </div>
        <button className="btn-settings" onClick={onSettings} title="Configuración">
          ⚙
        </button>
      </header>

      {/* ── Contenido principal ──────────────────────────────── */}
      <main className="dashboard-main">
        <div className="dashboard-top-row">
          <h1 className="dashboard-title">Tus historias</h1>
          <button className="btn-new-story" onClick={onCrear}>
            + Crear nueva historia
          </button>
        </div>

        {cargando ? (
          <p className="dashboard-loading">Cargando...</p>

        ) : historias.length === 0 ? (
          <div className="dashboard-empty">
            <div className="dashboard-empty-icon">📖</div>
            <p className="dashboard-empty-title">No tenés historias todavía</p>
            <p className="dashboard-empty-desc">
              Creá tu primera historia para empezar a escribir.
            </p>
          </div>

        ) : (
          <ul className="story-list">
            {historias.map((h) => (
              <li key={h.id} className="story-card">
                <div className="story-card-info">
                  <span className="story-card-title">{h.titulo}</span>
                  <span className="story-card-meta">
                    {h.capitulos_count} capítulo{h.capitulos_count !== 1 ? 's' : ''}
                    {' · '}
                    Actualizado {formatDate(h.updated_at)}
                  </span>
                </div>
                <button className="btn-continue" onClick={() => onAbrir(h.id)}>
                  Continuar
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

    </div>
  )
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day:   'numeric',
    month: 'short',
    year:  'numeric',
  })
}
