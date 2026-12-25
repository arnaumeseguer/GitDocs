import { Bookmark, FilePen, FileText, Layers, Settings, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import type { StringKey } from '../i18n/strings'
import { useLanguage } from '../i18n/LanguageProvider'

const links: { to: string; label: StringKey; icon: LucideIcon }[] = [
  { to: '/', label: 'page_new', icon: FilePen },
  { to: '/saved', label: 'page_saved', icon: Bookmark },
  { to: '/templates', label: 'page_templates', icon: Layers },
  { to: '/settings', label: 'page_settings', icon: Settings },
]

export default function Sidebar() {
  const { t } = useLanguage()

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
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
