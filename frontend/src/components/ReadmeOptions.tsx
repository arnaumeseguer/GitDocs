import { useLanguage } from '../i18n/LanguageProvider'
import { outputLanguages, type ReadmeSettings } from '../lib/settings'
import ChoiceGroup from './ChoiceGroup'

interface ReadmeOptionsProps {
  settings: ReadmeSettings
  onChange: (settings: ReadmeSettings) => void
}

export default function ReadmeOptions({ settings, onChange }: ReadmeOptionsProps) {
  const { t } = useLanguage()

  function update(change: Partial<ReadmeSettings>) {
    onChange({ ...settings, ...change })
  }

  return (
    <div className="card options">
      <ChoiceGroup
        name="length"
        legend={t('length')}
        value={settings.length}
        onChange={(length) => update({ length })}
        options={[
          { value: 'concise', label: t('concise') },
          { value: 'balanced', label: t('balanced') },
          { value: 'detailed', label: t('detailed') },
        ]}
      />
      <ChoiceGroup
        name="tone"
        legend={t('tone')}
        value={settings.tone}
        onChange={(tone) => update({ tone })}
        options={[
          { value: 'professional', label: t('professional') },
          { value: 'playful', label: t('playful') },
          { value: 'academic', label: t('academic') },
        ]}
      />
      <ChoiceGroup
        name="emoji"
        legend={t('emoji')}
        value={settings.emoji}
        onChange={(emoji) => update({ emoji })}
        options={[
          { value: 'none', label: t('none') },
          { value: 'minimal', label: t('few') },
          { value: 'vibrant', label: t('many') },
        ]}
      />
      <fieldset className="choices">
        <legend>{t('include')}</legend>
        {(['badges', 'license', 'contributing'] as const).map((section) => (
          <label key={section} className="choice">
            <input
              type="checkbox"
              checked={settings[section]}
              onChange={(event) => update({ [section]: event.target.checked })}
            />
            <span>{t(section)}</span>
          </label>
        ))}
      </fieldset>
      <label className="field">
        {t('template')}
        <select
          value={settings.template}
          onChange={(event) =>
            update({ template: event.target.value as ReadmeSettings['template'] })
          }
        >
          {(['standard', 'minimal', 'library', 'cli', 'saas', 'research'] as const).map((id) => (
            <option key={id} value={id}>
              {t(`template_${id}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {t('output_language')}
        <select
          value={settings.language}
          onChange={(event) =>
            update({ language: event.target.value as ReadmeSettings['language'] })
          }
        >
          {outputLanguages.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
