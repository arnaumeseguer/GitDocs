export type Model = 'groq' | 'gemini'
export const modelNames: Record<Model, string> = { groq: 'Groq', gemini: 'Gemini' }

export const templates = ['standard', 'minimal', 'library', 'cli', 'saas', 'research'] as const
export type Template = (typeof templates)[number]

/** Besides `model` and `fallback`, the same options the backend accepts (backend/prompt.py). */
export interface ReadmeSettings {
  model: Model
  /** Whether the other AIs may answer when the chosen one fails. */
  fallback: boolean
  language: 'en' | 'es' | 'ca' | 'fr' | 'pt' | 'de' | 'ja'
  length: 'concise' | 'balanced' | 'detailed'
  tone: 'professional' | 'playful' | 'academic'
  emoji: 'none' | 'minimal' | 'vibrant'
  template: Template
  license: boolean
  badges: boolean
  contributing: boolean
}

export const defaultSettings: ReadmeSettings = {
  model: 'groq',
  fallback: false,
  language: 'en',
  length: 'balanced',
  tone: 'professional',
  emoji: 'minimal',
  template: 'standard',
  license: true,
  badges: true,
  contributing: true,
}

export const outputLanguages: { code: ReadmeSettings['language']; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'ca', name: 'Català' },
  { code: 'fr', name: 'Français' },
  { code: 'pt', name: 'Português' },
  { code: 'de', name: 'Deutsch' },
  { code: 'ja', name: '日本語' },
]
