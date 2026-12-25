import { useLanguage } from '../i18n/LanguageProvider'
import { languages, type Language } from '../i18n/strings'

export default function LanguageSelect({ className }: { className?: string }) {
  const { language, setLanguage, t } = useLanguage()

  return (
    <select
      className={className}
      aria-label={t('language')}
      value={language}
      onChange={(event) => setLanguage(event.target.value as Language)}
    >
      {languages.map(({ code, name }) => (
        <option key={code} value={code}>
          {name}
        </option>
      ))}
    </select>
  )
}
