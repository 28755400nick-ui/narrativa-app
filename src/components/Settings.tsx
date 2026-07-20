import React, { useState } from 'react'
import type { EditorSettings, UserSettings } from '../types'

// Clave localStorage para la API key de IA.
// Se lee y escribe solo en este componente — nunca viaja al backend.
const AI_KEY_STORAGE = 'narrativa_ai_key'

interface Props {
  editorSettings: EditorSettings
  userSettings:   UserSettings
  onSave: (editor: EditorSettings, user: UserSettings) => void
  onBack: () => void
}

export default function Settings({ editorSettings, userSettings, onSave, onBack }: Props) {
  // Estado local: el usuario edita aquí antes de confirmar con "Guardar cambios".
  // Esto permite cancelar sin que los cambios se apliquen.
  const [editor,      setEditor]      = useState<EditorSettings>(editorSettings)
  const [user,        setUser]        = useState<UserSettings>(userSettings)
  // API key: se inicializa desde localStorage y se guarda ahí al hacer submit.
  // No se propaga al estado global ni a ningún prop — permanece solo en el navegador.
  const [apiKey,      setApiKey]      = useState(() => localStorage.getItem(AI_KEY_STORAGE) ?? '')
  const [showApiKey,  setShowApiKey]  = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    localStorage.setItem(AI_KEY_STORAGE, apiKey.trim())
    onSave(editor, user)
  }

  return (
    <div className="settings">

      {/* ── Topbar ──────────────────────────────────────────────── */}
      <header className="settings-topbar">
        <button className="settings-back" onClick={onBack}>
          ← Volver
        </button>
        <span className="settings-heading">Configuración</span>
        {/* Espacio vacío para centrar el título */}
        <span className="settings-back" style={{ visibility: 'hidden' }}>← Volver</span>
      </header>

      {/* ── Contenido ───────────────────────────────────────────── */}
      <main className="settings-main">
        <form onSubmit={handleSubmit} className="settings-form">

          {/* ── Perfil ────────────────────────────────────────────── */}
          <section className="settings-section">
            <h2 className="settings-section-title">Tu perfil</h2>

            <div className="settings-field">
              <label className="settings-label">Nombre</label>
              <input
                className="settings-input"
                type="text"
                placeholder="¿Cómo te llamás?"
                value={user.nombre}
                onChange={e => setUser({ ...user, nombre: e.target.value })}
              />
            </div>
          </section>

          {/* ── Interfaz ──────────────────────────────────────────── */}
          <section className="settings-section">
            <h2 className="settings-section-title">Interfaz</h2>

            <div className="settings-field">
              <label className="settings-label">Tema</label>
              <div className="settings-options">
                <button
                  type="button"
                  className={`settings-option ${editor.theme === 'dark' ? 'settings-option--active' : ''}`}
                  onClick={() => setEditor({ ...editor, theme: 'dark' })}
                >
                  Oscuro
                </button>
                <button
                  type="button"
                  className={`settings-option ${editor.theme === 'light' ? 'settings-option--active' : ''}`}
                  onClick={() => setEditor({ ...editor, theme: 'light' })}
                >
                  Claro
                </button>
              </div>
            </div>

            <div className="settings-field">
              <label className="settings-label">Idioma</label>
              <select
                className="settings-select"
                value={editor.idioma}
                onChange={e => setEditor({ ...editor, idioma: e.target.value as EditorSettings['idioma'] })}
              >
                <option value="es">Español</option>
                <option value="pt">Portugués</option>
                <option value="en">Inglés</option>
              </select>
              <span className="settings-hint">
                La traducción completa de la interfaz estará disponible próximamente.
              </span>
            </div>
          </section>

          {/* ── Editor ────────────────────────────────────────────── */}
          <section className="settings-section">
            <h2 className="settings-section-title">Editor</h2>

            <div className="settings-field">
              <label className="settings-label">
                Tamaño de fuente — <strong>{editor.fontSize}px</strong>
              </label>
              <input
                className="settings-range"
                type="range"
                min={14}
                max={26}
                step={1}
                value={editor.fontSize}
                onChange={e => setEditor({ ...editor, fontSize: Number(e.target.value) })}
              />
              <div className="settings-range-labels">
                <span>14px</span>
                <span>26px</span>
              </div>
            </div>

            <div className="settings-field">
              <label className="settings-label">Ancho del texto</label>
              <div className="settings-options">
                <button
                  type="button"
                  className={`settings-option ${editor.textWidth === 'normal' ? 'settings-option--active' : ''}`}
                  onClick={() => setEditor({ ...editor, textWidth: 'normal' })}
                >
                  Normal (680px)
                </button>
                <button
                  type="button"
                  className={`settings-option ${editor.textWidth === 'wide' ? 'settings-option--active' : ''}`}
                  onClick={() => setEditor({ ...editor, textWidth: 'wide' })}
                >
                  Amplio (900px)
                </button>
              </div>
            </div>

            <div className="settings-field settings-field--row">
              <div className="settings-field-text">
                <span className="settings-label">Autoguardado</span>
                <span className="settings-hint">Guarda automáticamente mientras escribís</span>
              </div>
              <button
                type="button"
                className={`settings-toggle ${editor.autoSave ? 'settings-toggle--on' : ''}`}
                onClick={() => setEditor({ ...editor, autoSave: !editor.autoSave })}
              >
                {editor.autoSave ? 'Activado' : 'Desactivado'}
              </button>
            </div>

            <div className="settings-field settings-field--row">
              <div className="settings-field-text">
                <span className="settings-label">Conteo de palabras</span>
                <span className="settings-hint">Muestra el progreso diario en el panel de análisis</span>
              </div>
              <button
                type="button"
                className={`settings-toggle ${editor.wordCount ? 'settings-toggle--on' : ''}`}
                onClick={() => setEditor({ ...editor, wordCount: !editor.wordCount })}
              >
                {editor.wordCount ? 'Visible' : 'Oculto'}
              </button>
            </div>
          </section>

          {/* ── Inteligencia Artificial ────────────────────────────── */}
          <section className="settings-section">
            <h2 className="settings-section-title">Inteligencia Artificial</h2>

            <div className="settings-field">
              <label className="settings-label">Tu API Key de IA</label>
              <div className="settings-apikey-row">
                <input
                  className="settings-input settings-input--mono"
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="sk-... o sk-ant-..."
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="settings-apikey-toggle"
                  onClick={() => setShowApiKey(v => !v)}
                  title={showApiKey ? 'Ocultar' : 'Mostrar'}
                >
                  {showApiKey ? '🙈' : '👁'}
                </button>
              </div>
              <span className="settings-hint">
                Se guarda solo en tu navegador. Nunca se envía al servidor.
                Funciones de IA disponibles próximamente.
              </span>
            </div>
          </section>

          <button type="submit" className="settings-save-btn">
            Guardar cambios
          </button>

        </form>
      </main>
    </div>
  )
}
