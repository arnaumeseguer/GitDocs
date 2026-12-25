import { Outlet } from 'react-router'
import type { HistoryItem } from '../lib/history'
import LanguageSelect from './LanguageSelect'
import Sidebar from './Sidebar'

interface LayoutProps {
  history: HistoryItem[]
  generating: boolean
}

export default function Layout({ history, generating }: LayoutProps) {
  return (
    <div className="shell">
      <Sidebar history={history} generating={generating} />
      <div className="content">
        <header className="topbar">
          <LanguageSelect className="language-select" />
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
