import { FolderOpen, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import PageHeader from '../components/PageHeader'
import FallbackSwitch from '../components/FallbackSwitch'
import ModelSelect from '../components/ModelSelect'
import ReadmeOptions from '../components/ReadmeOptions'
import RepositoryPreview from '../components/RepositoryPreview'
import { useLanguage } from '../i18n/LanguageProvider'
import {
  ApiError,
  generateReadme,
  parseGithubUrl,
  type ErrorCode,
  type ReadmeResult,
  type Repository,
} from '../lib/api'
import { knownRepository, lookUpRepository } from '../lib/repositoryLookup'
import { modelNames, type ReadmeSettings } from '../lib/settings'
import { session, useStoredState } from '../lib/useStoredState'

const examples = ['facebook/react', 'vercel/next.js', 'tailwindlabs/tailwindcss']

type Preview =
  | { state: 'empty' | 'loading' }
  | { state: 'ready'; repository: Repository }
  | { state: 'error'; code: ErrorCode }

function errorCode(error: unknown): ErrorCode {
  return error instanceof ApiError ? error.code : 'backend_unavailable'
}

interface NewReadmePageProps {
  settings: ReadmeSettings
  onSettingsChange: (settings: ReadmeSettings) => void
  onResult: (result: ReadmeResult) => void
}

export default function NewReadmePage({
  settings,
  onSettingsChange,
  onResult,
}: NewReadmePageProps) {
  const { t } = useLanguage()
  const [url, setUrl] = useStoredState('gitdocs_url', '', session)
  const [preview, setPreview] = useState<Preview>({ state: 'empty' })
  const [progress, setProgress] = useState<string | null>(null)
  const [error, setError] = useState<ErrorCode | null>(null)
  const generation = useRef<AbortController>(null)

  const id = parseGithubUrl(url)
  const owner = id?.owner
  const repo = id?.repo

  // Show the repository shortly after a valid URL is typed or pasted.
  useEffect(() => {
    setError(null)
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

  // Leaving the page cancels a generation in progress.
  useEffect(() => () => generation.current?.abort(), [])

  async function generate(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    const controller = new AbortController()
    generation.current = controller
    setError(null)
    setProgress(t('reading_repository'))
    try {
      const result = await generateReadme(id, settings, controller.signal, (trying) =>
        setProgress(t('generating_with').replace('{model}', modelNames[trying])),
      )
      if (!controller.signal.aborted) onResult(result)
    } catch (reason) {
      if (!controller.signal.aborted) setError(errorCode(reason))
    } finally {
      setProgress(null)
    }
  }

  async function openFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) onResult({ readme: await file.text(), name: file.name, createdAt: Date.now() })
  }

  const generating = progress !== null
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
              onChange={(event) => setUrl(event.target.value)}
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
                  onClick={() => setUrl(`https://github.com/${example}`)}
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
              disabled={generating || preview.state !== 'ready'}
            >
              <Sparkles size={16} aria-hidden />
              {generating ? t('generating') : t('generate')}
            </button>
          </div>

          <div role="status">
            {generating && (
              <div className="progress">
                <p>{progress}</p>
                <span className="progress-bar" />
              </div>
            )}
          </div>
          {error && (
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
