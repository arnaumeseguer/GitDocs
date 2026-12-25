import { FolderOpen, Sparkles } from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import PageHeader from '../components/PageHeader'
import FallbackSwitch from '../components/FallbackSwitch'
import ModelSelect from '../components/ModelSelect'
import ReadmeOptions from '../components/ReadmeOptions'
import RepositoryPreview from '../components/RepositoryPreview'
import { useLanguage } from '../i18n/LanguageProvider'
import {
  errorCode,
  parseGithubUrl,
  type ErrorCode,
  type ReadmeResult,
  type Repository,
  type Usage,
} from '../lib/api'
import { knownRepository, lookUpRepository } from '../lib/repositoryLookup'
import { modelNames, type ReadmeSettings } from '../lib/settings'
import type { Generation, Progress } from '../lib/useGeneration'
import { session, useStoredState } from '../lib/useStoredState'

const examples = ['facebook/react', 'vercel/next.js', 'tailwindlabs/tailwindcss']

type Preview =
  | { state: 'empty' | 'loading' }
  | { state: 'ready'; repository: Repository }
  | { state: 'error'; code: ErrorCode }

interface NewReadmePageProps {
  settings: ReadmeSettings
  onSettingsChange: (settings: ReadmeSettings) => void
  usage: Usage | null
  generation: Generation
  onOpenFile: (result: ReadmeResult) => void
}

export default function NewReadmePage({
  settings,
  onSettingsChange,
  usage,
  generation,
  onOpenFile,
}: NewReadmePageProps) {
  const { t } = useLanguage()
  const [url, setUrl] = useStoredState('gitdocs_url', '', session)
  const [preview, setPreview] = useState<Preview>({ state: 'empty' })
  const { progress, error } = generation

  const id = parseGithubUrl(url)
  const owner = id?.owner
  const repo = id?.repo

  // Show the repository shortly after a valid URL is typed or pasted.
  useEffect(() => {
    if (!owner || !repo) {
      setPreview({ state: 'empty' })
      return
    }
    const known = knownRepository({ owner, repo })
    if (known) {
      setPreview({ state: 'ready', repository: known })
      return
    }
    setPreview({ state: 'loading' })
    let current = true
    const timer = setTimeout(async () => {
      try {
        const repository = await lookUpRepository({ owner, repo })
        if (current) setPreview({ state: 'ready', repository })
      } catch (reason) {
        if (current) setPreview({ state: 'error', code: errorCode(reason) })
      }
    }, 400)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [owner, repo])

  function changeUrl(next: string) {
    setUrl(next)
    generation.clearError()
  }

  function generate(event: FormEvent) {
    event.preventDefault()
    if (id) generation.start(id, settings)
  }

  async function openFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) onOpenFile({ readme: await file.text(), name: file.name, createdAt: Date.now() })
  }

  function progressText(current: Progress) {
    if (current.step === 'reading') return t('reading_repository')
    if (current.step === 'recovering') return t('recovering')
    return t('generating_with').replace('{model}', modelNames[current.model])
  }

  const generating = progress !== null
  const noneLeft = usage?.remaining === 0
  const invalidUrl = url.trim() !== '' && !id

  return (
    <>
      <PageHeader title={t('page_new')} subtitle={t('new_subtitle')} />

      <form onSubmit={generate} className="stack">
        <div className="card stack-small">
          <label className="field">
            {t('url_label')}
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder={t('url_placeholder')}
              value={url}
              disabled={generating}
              aria-invalid={invalidUrl}
              onChange={(event) => changeUrl(event.target.value)}
            />
          </label>

          {url === '' && (
            <p className="examples">
              {t('examples')}
              {examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  className="link"
                  onClick={() => changeUrl(`https://github.com/${example}`)}
                >
                  {example}
                </button>
              ))}
            </p>
          )}

          <div aria-live="polite">
            {invalidUrl && <p className="notice">{t('invalid_url')}</p>}
            {preview.state === 'loading' && <p className="repository muted">{t('looking_up')}</p>}
            {preview.state === 'ready' && <RepositoryPreview repository={preview.repository} />}
            {preview.state === 'error' && <p className="notice">{t(preview.code)}</p>}
          </div>

          <div className="actions">
            <FallbackSwitch
              checked={settings.fallback}
              disabled={generating}
              onChange={(fallback) => onSettingsChange({ ...settings, fallback })}
            />
            <label className="model">
              {t('model')}
              <ModelSelect
                value={settings.model}
                disabled={generating}
                onChange={(model) => onSettingsChange({ ...settings, model })}
              />
            </label>
            <button
              type="submit"
              className="button primary"
              disabled={generating || noneLeft || preview.state !== 'ready'}
            >
              <Sparkles size={16} aria-hidden />
              {generating ? t('generating') : t('generate')}
            </button>
          </div>

          {usage && (
            <p className="usage">
              {noneLeft
                ? t('daily_limit')
                : t('usage')
                    .replace('{remaining}', String(usage.remaining))
                    .replace('{limit}', String(usage.limit))}
            </p>
          )}

          <div role="status">
            {progress && (
              <div className="progress">
                <p>{progressText(progress)}</p>
                <span className="progress-bar" />
              </div>
            )}
          </div>
          {error && error !== 'daily_limit' && (
            <p className="notice" role="alert">
              {t(error)}
            </p>
          )}
        </div>

        <ReadmeOptions settings={settings} onChange={onSettingsChange} />
      </form>

      <div className="card open-file">
        <div>
          <p className="open-file-title">{t('open_file_title')}</p>
          <p className="muted">{t('open_file_subtitle')}</p>
        </div>
        <label className="button">
          <FolderOpen size={16} aria-hidden />
          {t('open_file')}
          <input type="file" accept=".md,.markdown" className="visually-hidden" onChange={openFile} />
        </label>
      </div>
    </>
  )
}
