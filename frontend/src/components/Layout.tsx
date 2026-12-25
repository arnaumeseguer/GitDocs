import { Outlet } from 'react-router'
import { languages, type Language } from '../i18n/strings'
import { useLanguage } from '../i18n/LanguageProvider'
import Sidebar from './Sidebar'

export default function Layout() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div className="shell">
      <Sidebar />
      <div className="content">
        <header className="topbar">
          <select
            className="language-select"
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
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
