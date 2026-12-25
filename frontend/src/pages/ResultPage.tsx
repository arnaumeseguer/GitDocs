import { ArrowLeft, Bookmark, BookmarkCheck, Download } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import CopyButton from '../components/CopyButton'
import Markdown from '../components/Markdown'
import RepositoryStats from '../components/RepositoryStats'
import { useLanguage } from '../i18n/LanguageProvider'
import type { History } from '../lib/history'
import { modelNames } from '../lib/settings'

function download(readme: string) {
  const url = URL.createObjectURL(new Blob([readme], { type: 'text/markdown' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'README.md'
  link.click()
  URL.revokeObjectURL(url)
}

/** The four most used languages, as percentages. */
function languageShares(languages: Record<string, number>) {
  const total = Object.values(languages).reduce((sum, bytes) => sum + bytes, 0)
  return Object.entries(languages)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([name, bytes]) => ({ name, percent: Math.round((bytes / total) * 100) }))
}

export default function ResultPage({ history }: { history: History }) {
  const { language, t } = useLanguage()
  const { id } = useParams()
  const [view, setView] = useState<'preview' | 'markdown'>('preview')
  const item = history.items.find(({ createdAt }) => createdAt === Number(id))
  if (!item) return <Navigate to="/" replace />

  const { readme, name, createdAt, generation, saved } = item
  const date = new Date(createdAt).toLocaleString(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <div className="stack">
      <div className="result-header">
        <Link to="/" className="button">
          <ArrowLeft size={16} aria-hidden />
          {t('back')}
        </Link>
        <div className="result-title">
          <h1>{name}</h1>
          <p className="muted">
            {date}
            {generation && (
              <span className="badge">
                {t('generated_with')} {modelNames[generation.model]}
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          className="button"
          aria-pressed={saved}
          onClick={() => history.toggleSaved(createdAt)}
        >
          {saved ? <BookmarkCheck size={16} aria-hidden /> : <Bookmark size={16} aria-hidden />}
          {saved ? t('saved') : t('save')}
        </button>
        <CopyButton text={readme} className="button" />
        <button type="button" className="button primary" onClick={() => download(readme)}>
          <Download size={16} aria-hidden />
          {t('download')}
        </button>
      </div>

      {generation && generation.model !== generation.requestedModel && (
        <p className="notice info">
          {t('used_backup')
            .replace('{requested}', modelNames[generation.requestedModel])
            .replace('{used}', modelNames[generation.model])}
        </p>
      )}

      {generation && (
        <div className="result-facts">
          <RepositoryStats repository={generation.repository} />
          <p>
            {languageShares(generation.languages).map(({ name, percent }) => (
              <span key={name} className="badge">
                {name} {percent}%
              </span>
            ))}
          </p>
        </div>
      )}

      <div className="tabs">
        {(['preview', 'markdown'] as const).map((id) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
            {t(id)}
          </button>
        ))}
      </div>

      <div className="card">
        {view === 'preview' ? (
          <Markdown>{readme}</Markdown>
        ) : (
          <pre className="source">{readme}</pre>
        )}
      </div>
    </div>
  )
}
