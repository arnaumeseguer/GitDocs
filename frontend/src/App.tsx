import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router'
import Layout from './components/Layout'
import { fetchUsage, type ReadmeResult, type Usage } from './lib/api'
import { useHistory } from './lib/history'
import { defaultSettings, type ReadmeSettings, type Template } from './lib/settings'
import { useGeneration } from './lib/useGeneration'
import { local, useStoredState } from './lib/useStoredState'
import NewReadmePage from './pages/NewReadmePage'
import SavedPage from './pages/SavedPage'
import SettingsPage from './pages/SettingsPage'
import TemplatesPage from './pages/TemplatesPage'

// Loaded only when needed: it brings the whole Markdown renderer with it.
const ResultPage = lazy(() => import('./pages/ResultPage'))

export default function App() {
  const navigate = useNavigate()
  const history = useHistory()
  const [stored, setStored] = useStoredState<Partial<ReadmeSettings>>('gitdocs_settings', {}, local)
  // What every README starts with, chosen in Settings.
  const preferred: ReadmeSettings = { ...defaultSettings, ...stored }
  // What the next README will use: starts as the above and can be changed for just one.
  const [current, setCurrent] = useState(preferred)

  const [usage, setUsage] = useState<Usage | null>(null)
  const generation = useGeneration((result) => {
    refreshUsage()
    if (!result) return
    history.add(result)
    // On any other page, don't interrupt: it is already in the menu, under recent.
    if (window.location.pathname === '/') navigate(`/result/${result.createdAt}`)
  })

  // Asked when the app opens and after each generation.
  useEffect(refreshUsage, [])

  function refreshUsage() {
    fetchUsage().then(setUsage, () => setUsage(null))
  }

  function changePreferred(settings: ReadmeSettings) {
    setStored(settings)
    setCurrent(settings)
  }

  function showFile(result: ReadmeResult) {
    history.add(result)
    navigate(`/result/${result.createdAt}`)
  }

  function chooseTemplate(template: Template) {
    setCurrent({ ...current, template })
    navigate('/')
  }

  return (
    <Routes>
      <Route element={<Layout history={history.items} generating={generation.progress !== null} />}>
        <Route
          index
          element={
            <NewReadmePage
              settings={current}
              onSettingsChange={setCurrent}
              usage={usage}
              generation={generation}
              onOpenFile={showFile}
            />
          }
        />
        <Route
          path="result/:id"
          element={
            <Suspense>
              <ResultPage history={history} />
            </Suspense>
          }
        />
        <Route path="saved" element={<SavedPage history={history} />} />
        <Route
          path="templates"
          element={<TemplatesPage selected={current.template} onChoose={chooseTemplate} />}
        />
        <Route
          path="settings"
          element={
            <SettingsPage settings={preferred} onChange={changePreferred} history={history} />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
