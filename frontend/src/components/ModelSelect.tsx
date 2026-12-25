import { modelNames, type Model } from '../lib/settings'

interface ModelSelectProps {
  value: Model
  disabled?: boolean
  onChange: (model: Model) => void
}

export default function ModelSelect({ value, disabled, onChange }: ModelSelectProps) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as Model)}
    >
      {Object.entries(modelNames).map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  )
}
