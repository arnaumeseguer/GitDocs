import PageHeader from '../components/PageHeader'
import { useLanguage } from '../i18n/LanguageProvider'

export default function SavedPage() {
  const { t } = useLanguage()

  return (
    <>
      <PageHeader title={t('page_saved')} subtitle={t('saved_subtitle')} />
      <div className="card placeholder">{t('coming_soon')}</div>
    </>
  )
}
