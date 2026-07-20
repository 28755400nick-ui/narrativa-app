// Tipos compartidos entre componentes.
// Están aquí para no duplicarlos en cada archivo.

export interface Chapter {
  id: number
  title: string
  wordCount: number
}

// Historia que viene del backend (GET /api/historias)
export interface Historia {
  id: number
  titulo: string
  descripcion: string | null
  updated_at: string
  capitulos_count: number
}

// Capítulo completo con contenido HTML (GET /api/capitulos/{id})
export interface CapituloData {
  id: number
  historia_id: number
  titulo: string
  contenido: string | null
  numero_palabras: number
  orden: number
  updated_at: string
}

export interface Personaje {
  id: number
  historia_id: number
  nombre: string
  rol: string | null
  descripcion: string | null
}

export interface Lugar {
  id: number
  historia_id: number
  nombre: string
  tipo: string | null
  descripcion: string | null
}

export interface Nota {
  id: number
  historia_id: number
  contenido: string
  created_at: string
}

// ─── Preferencias del usuario ────────────────────────────────────────
// Guardadas en localStorage hasta que haya autenticación.

export interface UserSettings {
  nombre: string
}

export interface EditorSettings {
  theme:     'dark' | 'light'
  idioma:    'es' | 'pt' | 'en'
  fontSize:  number           // px, entre 14 y 26
  textWidth: 'normal' | 'wide' // normal = 680px, wide = 900px
  autoSave:  boolean
  wordCount: boolean          // muestra/oculta el footer de progreso diario
}

export const defaultUserSettings: UserSettings = {
  nombre: '',
}

export const defaultEditorSettings: EditorSettings = {
  theme:     'dark',
  idioma:    'es',
  fontSize:  19,
  textWidth: 'normal',
  autoSave:  true,
  wordCount: true,
}
