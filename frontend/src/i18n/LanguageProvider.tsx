import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { strings, type Language, type StringKey } from './strings'

const STORAGE_KEY = 'gitdocs_ui_lang'

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  t: (key: StringKey) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

function isLanguage(value: string | null): value is Language {
  return value !== null && Object.hasOwn(strings, value)
}

/** Saved choice first, then the browser's languages, then English. */
function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // Storage can be blocked by the browser; the app still works without it.
  }
  const preferred = navigator.languages.map((tag) => tag.split('-')[0])
  return preferred.find(isLanguage) ?? 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  function setLanguage(next: Language) {
    setLanguageState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not saved, but the change still applies to this visit.
    }
  }

  return (
    <LanguageContext value={{ language, setLanguage, t: (key) => strings[language][key] }}>
      {children}
    </LanguageContext>
  )
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider')
  return value
}
