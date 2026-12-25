import { CircleDot, Eye, GitFork, Star, type LucideIcon } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageProvider'
import type { StringKey } from '../i18n/strings'
import type { Repository } from '../lib/api'

const stats: { key: 'stars' | 'forks' | 'watchers' | 'issues'; label: StringKey; icon: LucideIcon }[] = [
  { key: 'stars', label: 'stars', icon: Star },
  { key: 'forks', label: 'forks', icon: GitFork },
  { key: 'watchers', label: 'watchers', icon: Eye },
  { key: 'issues', label: 'issues', icon: CircleDot },
]

export default function RepositoryStats({ repository }: { repository: Repository }) {
  const { language, t } = useLanguage()
  const compact = new Intl.NumberFormat(language, { notation: 'compact', maximumFractionDigits: 1 })

  return (
    <ul className="stats">
      {stats.map(({ key, label, icon: Icon }) => (
        <li key={key}>
          <Icon size={15} aria-hidden />
          <strong>{compact.format(repository[key])}</strong> {t(label)}
        </li>
      ))}
    </ul>
  )
}
