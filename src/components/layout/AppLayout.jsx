
import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useWorkspaceStore } from '../../store/workspaceStore'
import KeyboardShortcuts from './KeyboardShortcuts'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

 
const preferences = useWorkspaceStore(
  (state) => state.preferences ?? {},
)



 
useEffect(() => {
  const handleEscape = (event) => { if (event.key === 'Escape') setMobileOpen(false) }
  window.addEventListener('keydown', handleEscape)
  return () => window.removeEventListener('keydown', handleEscape)
}, [])

useEffect(() => {
  const root = document.documentElement

  root.dataset.theme = preferences.theme === 'dark' ? 'dark' : 'light'
  root.dataset.compact = preferences.compactMode ? 'true' : 'false'
  root.dataset.motion = preferences.animations === false ? 'reduced' : 'full'

  root.classList.toggle('dark', preferences.theme === 'dark')
}, [
  preferences.theme,
  preferences.compactMode,
  preferences.animations,
])


  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] transition-colors duration-200">
      <Sidebar
        collapsed={false}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="min-h-screen transition-[margin] duration-200 lg:ml-[252px]">
        <Topbar
          mobileOpen={mobileOpen}
          onOpenMobile={() => setMobileOpen((value) => !value)}
        />

        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
      <KeyboardShortcuts />
    </div>
  )
}
