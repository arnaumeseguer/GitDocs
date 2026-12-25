import { FolderGit2 } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageProvider'
import type { Repository } from '../lib/api'
import RepositoryStats from './RepositoryStats'

export default function RepositoryPreview({ repository }: { repository: Repository }) {
  const { t } = useLanguage()

  return (
    <section className="repository" aria-label={t('repository')}>
      <FolderGit2 size={20} className="repository-icon" aria-hidden />
      <div>
        <p className="repository-name">
          {repository.full_name}
          {repository.language && <span className="badge">{repository.language}</span>}
        </p>
        <p className="muted">{repository.description ?? t('no_description')}</p>
        <RepositoryStats repository={repository} />
      </div>
    </section>
  )
}
