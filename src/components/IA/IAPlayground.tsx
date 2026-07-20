// ─── IAPlayground.tsx ─────────────────────────────────────────────────────────
// Panel de pruebas de IA completamente independiente del editor.
// Lee la API key desde localStorage ("narrativa_ai_key").
// No modifica ningún estado externo ni envía datos al backend.

import React, { useState } from 'react'
import * as IAService from '../../services/IAService'

const AI_KEY_STORAGE = 'narrativa_ai_key'

// ─── Configuración de modos ───────────────────────────────────────────────────

type Mode =
  | 'rewrite'
  | 'analyzeCharacters'
  | 'analyzeWorld'
  | 'detectInconsistencies'
  | 'expandScene'
  | 'editorReview'

interface ModeConfig {
  label:       string
  placeholder: string
  subOptions?: { key: string; label: string; values: { value: string; label: string }[] }
}

const MODES: { mode: Mode; config: ModeConfig }[] = [
  {
    mode: 'rewrite',
    config: {
      label:       'Reescribir fragmento',
      placeholder: 'Pega aquí el fragmento que quieres reescribir…',
      subOptions: {
        key:    'style',
        label:  'Estilo',
        values: [
          { value: 'descriptivo',  label: 'Descriptivo' },
          { value: 'tenso',        label: 'Tenso / thriller' },
          { value: 'poético',      label: 'Poético' },
          { value: 'minimalista',  label: 'Minimalista' },
          { value: 'épico',        label: 'Épico' },
          { value: 'íntimo',       label: 'Íntimo / introspectivo' },
        ],
      },
    },
  },
  {
    mode: 'analyzeCharacters',
    config: {
      label:       'Analizar personajes',
      placeholder: 'Pega aquí el texto completo del capítulo o historia…',
    },
  },
  {
    mode: 'analyzeWorld',
    config: {
      label:       'Coherencia del mundo',
      placeholder: 'Pega aquí el texto completo del capítulo o historia…',
    },
  },
  {
    mode: 'detectInconsistencies',
    config: {
      label:       'Detectar incoherencias',
      placeholder: 'Pega aquí el texto completo del capítulo o historia…',
    },
  },
  {
    mode: 'expandScene',
    config: {
      label:       'Expandir escena',
      placeholder: 'Pega aquí el fragmento que quieres expandir…',
      subOptions: {
        key:    'expandMode',
        label:  'Tipo de expansión',
        values: [
          { value: 'detalle',    label: 'Detalle sensorial' },
          { value: 'diálogo',    label: 'Diálogo' },
          { value: 'atmósfera',  label: 'Atmósfera / tensión' },
        ],
      },
    },
  },
  {
    mode: 'editorReview',
    config: {
      label:       'Revisión editorial',
      placeholder: 'Pega aquí el texto completo para una revisión editorial…',
    },
  },
]

// ─── Componente ───────────────────────────────────────────────────────────────

export default function IAPlayground() {
  const apiKey = localStorage.getItem(AI_KEY_STORAGE) ?? ''

  const [mode,       setMode]       = useState<Mode>('detectInconsistencies')
  const [subOption,  setSubOption]  = useState('minimalista')   // style / expandMode
  const [inputText,  setInputText]  = useState('')
  const [output,     setOutput]     = useState('')
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState<string | null>(null)
  const [copied,     setCopied]     = useState(false)

  const currentConfig = MODES.find(m => m.mode === mode)!.config
  const hasApiKey     = apiKey.trim().length > 0

  // ── Ejecutar la llamada a la IA ──────────────────────────────────────
  const handleRun = async () => {
    if (!hasApiKey) { setError('Configurá tu API key en Configuración → Inteligencia Artificial.'); return }
    if (!inputText.trim()) { setError('El texto de entrada está vacío.'); return }

    setLoading(true)
    setError(null)
    setOutput('')

    try {
      let result = ''

      switch (mode) {
        case 'rewrite':
          result = await IAService.rewriteText({ text: inputText, style: subOption, apiKey })
          break
        case 'analyzeCharacters':
          result = await IAService.analyzeCharacters({ fullStory: inputText, apiKey })
          break
        case 'analyzeWorld':
          result = await IAService.analyzeWorld({ fullStory: inputText, apiKey })
          break
        case 'detectInconsistencies':
          result = await IAService.detectInconsistencies({ fullStory: inputText, apiKey })
          break
        case 'expandScene':
          result = await IAService.expandScene({ text: inputText, mode: subOption, apiKey })
          break
        case 'editorReview':
          result = await IAService.editorReview({ fullStory: inputText, apiKey })
          break
      }

      setOutput(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  // ── Cambiar modo: resetear sub-opción al primer valor disponible ─────
  const handleModeChange = (newMode: Mode) => {
    setMode(newMode)
    setError(null)
    const config = MODES.find(m => m.mode === newMode)!.config
    if (config.subOptions) {
      setSubOption(config.subOptions.values[0].value)
    }
  }

  // ── Copiar resultado ─────────────────────────────────────────────────
  const handleCopy = async () => {
    if (!output) return
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // ── Limpiar ──────────────────────────────────────────────────────────
  const handleClear = () => {
    setInputText('')
    setOutput('')
    setError(null)
  }

  // ─── Render ──────────────────────────────────────────────────────────

  return (
    <div className="ia-playground">

      {/* ── Estado de la API key ──────────────────────────────────── */}
      <div className={`ia-key-status ${hasApiKey ? 'ia-key-status--ok' : 'ia-key-status--missing'}`}>
        {hasApiKey
          ? `● API key configurada (${apiKey.startsWith('sk-ant-') ? 'Anthropic' : 'OpenAI'})`
          : '○ Sin API key — ve a Configuración → IA'}
      </div>

      {/* ── Selector de modo ─────────────────────────────────────── */}
      <div className="ia-field">
        <label className="ia-label">Modo</label>
        <select
          className="ia-select"
          value={mode}
          onChange={e => handleModeChange(e.target.value as Mode)}
          disabled={loading}
        >
          {MODES.map(({ mode: m, config }) => (
            <option key={m} value={m}>{config.label}</option>
          ))}
        </select>
      </div>

      {/* ── Sub-opción contextual ─────────────────────────────────── */}
      {currentConfig.subOptions && (
        <div className="ia-field">
          <label className="ia-label">{currentConfig.subOptions.label}</label>
          <div className="ia-options">
            {currentConfig.subOptions.values.map(v => (
              <button
                key={v.value}
                type="button"
                className={`ia-option ${subOption === v.value ? 'ia-option--active' : ''}`}
                onClick={() => setSubOption(v.value)}
                disabled={loading}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Texto de entrada ─────────────────────────────────────── */}
      <div className="ia-field">
        <label className="ia-label">Texto de entrada</label>
        <textarea
          className="ia-textarea"
          placeholder={currentConfig.placeholder}
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          disabled={loading}
          rows={7}
        />
        <span className="ia-charcount">
          {inputText.trim().split(/\s+/).filter(Boolean).length} palabras
        </span>
      </div>

      {/* ── Acciones ─────────────────────────────────────────────── */}
      <div className="ia-actions">
        <button
          className="ia-btn ia-btn--primary"
          onClick={handleRun}
          disabled={loading || !inputText.trim()}
        >
          {loading ? '⏳ Procesando…' : '▶ Ejecutar IA'}
        </button>
        <button
          className="ia-btn ia-btn--ghost"
          onClick={handleClear}
          disabled={loading}
        >
          Limpiar
        </button>
      </div>

      {/* ── Error ────────────────────────────────────────────────── */}
      {error && (
        <div className="ia-error">⚠ {error}</div>
      )}

      {/* ── Resultado ────────────────────────────────────────────── */}
      {output && (
        <div className="ia-output-block">
          <div className="ia-output-header">
            <span className="ia-label">Resultado</span>
            <button
              className="ia-copy-btn"
              onClick={handleCopy}
              title="Copiar resultado"
            >
              {copied ? '✓ Copiado' : 'Copiar'}
            </button>
          </div>
          <pre className="ia-output">{output}</pre>
        </div>
      )}

    </div>
  )
}
