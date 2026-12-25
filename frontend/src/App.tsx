import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router'
import Layout from './components/Layout'
import type { ReadmeResult } from './lib/api'
import { session, useStoredState } from './lib/useStoredState'
import NewReadmePage from './pages/NewReadmePage'
import SavedPage from './pages/SavedPage'
import SettingsPage from './pages/SettingsPage'
import TemplatesPage from './pages/TemplatesPage'

// Loaded only when needed: it brings the whole Markdown renderer with it.
const ResultPage = lazy(() => import('./pages/ResultPage'))

export default function App() {
  const navigate = useNavigate()
  const [result, setResult] = useStoredState<ReadmeResult | null>('gitdocs_result', null, session)

  function showResult(next: ReadmeResult) {
    setResult(next)
    navigate('/result')
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<NewReadmePage onResult={showResult} />} />
        <Route
          path="result"
          element={
            result ? (
              <Suspense>
                <ResultPage result={result} />
              </Suspense>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="saved" element={<SavedPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
