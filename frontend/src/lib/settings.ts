/** The same options the backend accepts (backend/prompt.py). */
export interface ReadmeSettings {
  language: 'en' | 'es' | 'ca' | 'fr' | 'pt' | 'de' | 'ja'
  length: 'concise' | 'balanced' | 'detailed'
  tone: 'professional' | 'playful' | 'academic'
  emoji: 'none' | 'minimal' | 'vibrant'
  template: 'standard' | 'minimal' | 'library' | 'cli' | 'saas' | 'research'
  license: boolean
  badges: boolean
  contributing: boolean
}

export const defaultSettings: ReadmeSettings = {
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

export type Model = 'groq' | 'gemini'
export const modelNames: Record<Model, string> = { groq: 'Groq', gemini: 'Gemini' }
