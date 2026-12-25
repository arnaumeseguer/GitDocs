import { useLanguage } from '../i18n/LanguageProvider'

interface FallbackSwitchProps {
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

export default function FallbackSwitch({ checked, disabled, onChange }: FallbackSwitchProps) {
  const { t } = useLanguage()

  return (
    <label className="switch">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch-track" aria-hidden />
      {t('fallback')}
    </label>
  )
}
