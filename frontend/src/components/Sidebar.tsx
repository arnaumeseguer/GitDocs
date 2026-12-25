import { Bookmark, FilePen, FileText, Layers, Settings, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { useLanguage } from '../i18n/LanguageProvider'
import type { StringKey } from '../i18n/strings'
import type { HistoryItem } from '../lib/history'

const links: { to: string; label: StringKey; icon: LucideIcon }[] = [
  { to: '/', label: 'page_new', icon: FilePen },
  { to: '/saved', label: 'page_saved', icon: Bookmark },
  { to: '/templates', label: 'page_templates', icon: Layers },
  { to: '/settings', label: 'page_settings', icon: Settings },
]

interface SidebarProps {
  history: HistoryItem[]
  generating: boolean
}

export default function Sidebar({ history, generating }: SidebarProps) {
  const { t } = useLanguage()
  const savedCount = history.filter((item) => item.saved).length

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <FileText size={20} aria-hidden />
        </span>
        <div>
          <p className="brand-name">GitDocs</p>
          <p className="brand-tagline">{t('tagline')}</p>
        </div>
      </div>
      <nav className="nav" aria-label={t('navigation')}>
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end className="nav-link">
            <Icon size={18} aria-hidden />
            <span>{t(label)}</span>
            {to === '/' && generating && (
              <span className="working" role="img" aria-label={t('generating')} />
            )}
            {to === '/saved' && savedCount > 0 && <span className="count">{savedCount}</span>}
          </NavLink>
        ))}
      </nav>
      {history.length > 0 && (
        <section className="recent">
          <h2>{t('recent')}</h2>
          {history.slice(0, 5).map(({ createdAt, name }) => (
            <NavLink key={createdAt} to={`/result/${createdAt}`} className="recent-link">
              {name}
            </NavLink>
          ))}
        </section>
      )}
    </aside>
  )
}
