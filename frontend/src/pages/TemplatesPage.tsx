import {
  ArrowRight,
  Check,
  Cloud,
  FileText,
  FlaskConical,
  Library,
  Minus,
  Terminal,
  type LucideIcon,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useLanguage } from '../i18n/LanguageProvider'
import { templates, type Template } from '../lib/settings'

const icons: Record<Template, LucideIcon> = {
  standard: FileText,
  minimal: Minus,
  library: Library,
  cli: Terminal,
  saas: Cloud,
  research: FlaskConical,
}

interface TemplatesPageProps {
  selected: Template
  onChoose: (template: Template) => void
}

export default function TemplatesPage({ selected, onChoose }: TemplatesPageProps) {
  const { t } = useLanguage()

  return (
    <>
      <PageHeader title={t('page_templates')} subtitle={t('templates_subtitle')} />
      <ul className="templates">
        {templates.map((id) => {
          const Icon = icons[id]
          return (
            <li key={id}>
              <button
                type="button"
                className="card template"
                aria-current={id === selected}
                onClick={() => onChoose(id)}
              >
                <span className="template-name">
                  <Icon size={20} aria-hidden />
                  {t(`template_${id}`)}
                </span>
                <span className="muted">{t(`template_${id}_info`)}</span>
                <span className="template-action">
                  {t(id === selected ? 'template_selected' : 'template_use')}
                  {id === selected ? (
                    <Check size={15} aria-hidden />
                  ) : (
                    <ArrowRight size={15} aria-hidden />
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
