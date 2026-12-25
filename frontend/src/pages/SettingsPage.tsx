import FallbackSwitch from '../components/FallbackSwitch'
import LanguageSelect from '../components/LanguageSelect'
import ModelSelect from '../components/ModelSelect'
import PageHeader from '../components/PageHeader'
import ReadmeOptions from '../components/ReadmeOptions'
import { useLanguage } from '../i18n/LanguageProvider'
import type { History } from '../lib/history'
import { defaultSettings, type ReadmeSettings } from '../lib/settings'

interface SettingsPageProps {
  settings: ReadmeSettings
  onChange: (settings: ReadmeSettings) => void
  history: History
}

export default function SettingsPage({ settings, onChange, history }: SettingsPageProps) {
  const { t } = useLanguage()
  const unsaved = history.items.filter((item) => !item.saved).length

  return (
    <>
      <PageHeader title={t('page_settings')} subtitle={t('settings_subtitle')} />
      <div className="settings">
        <section>
          <h2>{t('general')}</h2>
          <div className="card options">
            <label className="field">
              {t('language')}
              <LanguageSelect />
            </label>
            <label className="field">
              {t('main_model')}
              <ModelSelect
                value={settings.model}
                onChange={(model) => onChange({ ...settings, model })}
              />
            </label>
            <div>
              <FallbackSwitch
                checked={settings.fallback}
                onChange={(fallback) => onChange({ ...settings, fallback })}
              />
              <p className="muted switch-info">{t('fallback_info')}</p>
            </div>
          </div>
        </section>

        <section>
          <h2>{t('readme_defaults')}</h2>
          <p className="muted">{t('readme_defaults_info')}</p>
          <ReadmeOptions settings={settings} onChange={onChange} />
        </section>

        <section>
          <h2>{t('your_data')}</h2>
          <p className="muted">{t('your_data_info')}</p>
          <div className="card data-actions">
            <button type="button" className="button" onClick={() => onChange(defaultSettings)}>
              {t('reset_options')}
            </button>
            <button
              type="button"
              className="button danger"
              disabled={unsaved === 0}
              onClick={() => {
                if (confirm(t('confirm_clear'))) history.clearUnsaved()
              }}
            >
              {t('clear_history')} ({unsaved})
            </button>
          </div>
        </section>
      </div>
    </>
  )
}
