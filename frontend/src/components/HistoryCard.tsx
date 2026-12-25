import { Bookmark, BookmarkCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { useLanguage } from '../i18n/LanguageProvider'
import type { HistoryItem } from '../lib/history'
import { modelNames } from '../lib/settings'

interface HistoryCardProps {
  item: HistoryItem
  onToggleSaved: () => void
  onRemove: () => void
}

export default function HistoryCard({ item, onToggleSaved, onRemove }: HistoryCardProps) {
  const { language, t } = useLanguage()
  const { createdAt, name, generation, saved } = item
  const date = new Date(createdAt).toLocaleString(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <li className="card history-card">
      <div className="history-text">
        <Link to={`/result/${createdAt}`}>{name}</Link>
        <p className="muted">
          {date}
          <span className="badge">{generation ? modelNames[generation.model] : t('file')}</span>
        </p>
        {generation?.repository.description && (
          <p className="muted">{generation.repository.description}</p>
        )}
      </div>
      <button
        type="button"
        className="icon-button"
        aria-pressed={saved}
        aria-label={`${t(saved ? 'unsave' : 'save')}: ${name}`}
        title={t(saved ? 'unsave' : 'save')}
        onClick={onToggleSaved}
      >
        {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
      </button>
      <button
        type="button"
        className="icon-button danger"
        aria-label={`${t('remove')}: ${name}`}
        title={t('remove')}
        onClick={onRemove}
      >
        <Trash2 size={18} />
      </button>
    </li>
  )
}
