import PageHeader from '../components/PageHeader'
import { useLanguage } from '../i18n/LanguageProvider'

export default function NewReadmePage() {
  const { t } = useLanguage()

  return (
    <>
      <PageHeader title={t('page_new')} subtitle={t('new_subtitle')} />
      <div className="card placeholder">{t('coming_soon')}</div>
    </>
  )
}
