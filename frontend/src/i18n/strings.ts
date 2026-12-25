const en = {
  tagline: 'AI README generator',
  language: 'Interface language',
  navigation: 'Main navigation',
  page_new: 'New README',
  page_saved: 'Saved',
  page_templates: 'Templates',
  page_settings: 'Settings',
  new_subtitle: 'Paste the URL of a public GitHub repository and generate a professional README with AI.',
  saved_subtitle: 'The READMEs you decide to keep.',
  templates_subtitle: 'Choose the base structure best suited for your project.',
  settings_subtitle: 'Global parameters applied to all generations.',
  coming_soon: 'This screen is on its way.',
}

export type StringKey = keyof typeof en
type Strings = Record<StringKey, string>

const ca: Strings = {
  tagline: 'Generador de README amb IA',
  language: 'Idioma de la interfície',
  navigation: 'Navegació principal',
  page_new: 'Nou README',
  page_saved: 'Desats',
  page_templates: 'Plantilles',
  page_settings: 'Configuració',
  new_subtitle: "Enganxa la URL d'un repositori públic de GitHub i genera un README professional amb IA.",
  saved_subtitle: 'Els README que decideixes conservar.',
  templates_subtitle: "Tria l'estructura base més adequada per al teu projecte.",
  settings_subtitle: 'Paràmetres globals aplicats a totes les generacions.',
  coming_soon: 'Aquesta pantalla està en camí.',
}

const es: Strings = {
  tagline: 'Generador de README con IA',
  language: 'Idioma de la interfaz',
  navigation: 'Navegación principal',
  page_new: 'Nuevo README',
  page_saved: 'Guardados',
  page_templates: 'Plantillas',
  page_settings: 'Configuración',
  new_subtitle: 'Pega la URL de un repositorio público de GitHub y genera un README profesional con IA.',
  saved_subtitle: 'Los README que decides conservar.',
  templates_subtitle: 'Elige la estructura base más adecuada para tu proyecto.',
  settings_subtitle: 'Parámetros globales aplicados a todas las generaciones.',
  coming_soon: 'Esta pantalla está en camino.',
}

export const strings = { ca, es, en }
export type Language = keyof typeof strings

export const languages: { code: Language; name: string }[] = [
  { code: 'ca', name: 'Català' },
  { code: 'es', name: 'Castellano' },
  { code: 'en', name: 'English' },
]
