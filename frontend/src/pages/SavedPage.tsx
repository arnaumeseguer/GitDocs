import { useState } from 'react'
import { Link } from 'react-router'
import HistoryCard from '../components/HistoryCard'
import PageHeader from '../components/PageHeader'
import { useLanguage } from '../i18n/LanguageProvider'
import type { History } from '../lib/history'

export default function SavedPage({ history }: { history: History }) {
  const { t } = useLanguage()
  const [view, setView] = useState<'saved' | 'history'>('saved')
  const saved = history.items.filter((item) => item.saved)
  const items = view === 'saved' ? saved : history.items
  const counts = { saved: saved.length, history: history.items.length }

  return (
    <>
      <PageHeader title={t('page_saved')} subtitle={t('saved_subtitle')} />
      <div className="stack">
        <div className="tabs">
          {(['saved', 'history'] as const).map((id) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {t(id === 'saved' ? 'page_saved' : 'history')} ({counts[id]})
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <div className="card empty">
            <p>{t(view === 'saved' ? 'saved_empty' : 'history_empty')}</p>
            <Link to="/" className="button primary">
              {t('page_new')}
            </Link>
          </div>
        ) : (
          <ul className="history">
            {items.map((item) => (
              <HistoryCard
                key={item.createdAt}
                item={item}
                onToggleSaved={() => history.toggleSaved(item.createdAt)}
                onRemove={() => {
                  if (confirm(t('confirm_remove').replace('{name}', item.name))) {
                    history.remove(item.createdAt)
                  }
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
