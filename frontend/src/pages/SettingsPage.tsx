import PageHeader from '../components/PageHeader'
import { useLanguage } from '../i18n/LanguageProvider'

export default function SettingsPage() {
  const { t } = useLanguage()

  return (
    <>
      <PageHeader title={t('page_settings')} subtitle={t('settings_subtitle')} />
      <div className="card placeholder">{t('coming_soon')}</div>
    </>
  )
}
