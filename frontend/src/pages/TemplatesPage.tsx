import PageHeader from '../components/PageHeader'
import { useLanguage } from '../i18n/LanguageProvider'

export default function TemplatesPage() {
  const { t } = useLanguage()

  return (
    <>
      <PageHeader title={t('page_templates')} subtitle={t('templates_subtitle')} />
      <div className="card placeholder">{t('coming_soon')}</div>
    </>
  )
}
