import { Bell, Gauge, LogOut, Menu, X, Activity as ActivityIcon, Keyboard, UserRound, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLocation } from 'react-router-dom'
import { useWorkspaceStore } from '../../store/workspaceStore'
import { useAuth } from '../../features/auth/AuthContext'
import GlobalSearch from './GlobalSearch'

const titles = {
  '/dashboard': 'Dashboard', '/tasks': 'My Tasks', '/projects': 'Projects',
  '/board': 'Kanban Board', '/calendar': 'Calendar', '/activity': 'Activity', '/settings': 'Settings', '/focus': 'Focus mode',
}

export default function Topbar({ mobileOpen, onOpenMobile }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [activityOpen, setActivityOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)
  const activityPanelRef = useRef(null)
  const activities = useWorkspaceStore((state) => state.activities)
  const recentActivities = activities.slice(0, 5)
  const auth = useAuth()

  useEffect(() => {
    if (!activityOpen) return undefined
    const handlePointerDown = (event) => {
      if (activityPanelRef.current && !activityPanelRef.current.contains(event.target)) {
        setActivityOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActivityOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [activityOpen])
  const pageTitle = location.pathname.startsWith('/tasks/') ? 'Task Details' : titles[location.pathname] || 'Workspace'

  const initials = (auth?.user?.name || 'Workspace Owner')
    .split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  useEffect(() => {
    if (!accountOpen) return undefined
    const close = (event) => { if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false); if (event.key === 'Escape') setAccountOpen(false) }
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [accountOpen])

  return (
    <header className="topbar sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--app-bg)]/90 px-4 text-[var(--app-text)] backdrop-blur-2xl sm:px-6 lg:px-8">
      <div className="topbar-leading flex min-w-0 items-center gap-3">
        <button type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={onOpenMobile} className="icon-button mobile-menu-button lg:hidden"><Menu size={19} /></button>
        <div className="topbar-brand flex shrink-0 items-center gap-2.5" aria-label="FlowForge workspace">
          <span className="topbar-brand-mark"><Gauge size={19} strokeWidth={2.2} /></span>
          <span className="topbar-brand-name">FlowForge<span>.</span><small>WORKSPACE OS</small></span>
        </div>
        <span className="topbar-heading-divider hidden sm:block" />
        <div className="topbar-page-heading min-w-0">
          <p className="truncate text-[14px] font-bold tracking-tight">{pageTitle}</p>
          <p className="mt-0.5 hidden text-[11px] text-[var(--text-subtle)] sm:block">Workspace <span className="mx-1.5 opacity-50">/</span> {pageTitle}</p>
        </div>
      </div>

      <div className="topbar-actions flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
        <div className="topbar-search"><GlobalSearch /></div>
        <button type="button" onClick={() => window.dispatchEvent(new Event('flowforge:open-shortcuts'))} aria-label="Show keyboard shortcuts" title="Keyboard shortcuts (?)" className="icon-button shortcuts-toggle"><Keyboard size={17} /></button>
        <div className="relative" ref={activityPanelRef}>
          <button
            type="button"
            aria-label="Open recent activity"
            aria-expanded={activityOpen}
            aria-haspopup="dialog"
            title="Recent activity"
            onClick={() => setActivityOpen((open) => !open)}
            className="icon-button notification-button"
          >
            <Bell size={17} />
            {recentActivities.length > 0 && <span className="notification-dot" />}
          </button>
          {activityOpen && (
            <section className="activity-popover" role="dialog" aria-label="Recent activity">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
                <div><p className="text-sm font-bold">Recent activity</p><p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Latest workspace updates</p></div>
                <button type="button" aria-label="Close recent activity" className="icon-button !h-8 !w-8" onClick={() => setActivityOpen(false)}><X size={15} /></button>
              </div>
              {recentActivities.length ? (
                <ul className="max-h-[min(55vh,360px)] overflow-y-auto py-1">
                  {recentActivities.map((item) => (
                    <li key={item.id}>
                      <button type="button" className="activity-popover-item" onClick={() => { setActivityOpen(false); navigate('/activity') }}>
                        <span className="activity-popover-icon"><ActivityIcon size={15} /></span>
                        <span className="min-w-0 flex-1"><span className="block text-xs font-semibold leading-5">{item.message || 'Workspace updated'}</span><span className="mt-1 block text-[10px] text-[var(--text-subtle)]">{item.createdAt && !Number.isNaN(new Date(item.createdAt).getTime()) ? new Date(item.createdAt).toLocaleString() : 'Recent update'}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">No activity yet. Updates will appear here.</p>}
              <button type="button" className="activity-popover-footer" onClick={() => { setActivityOpen(false); navigate('/activity') }}>View all activity <span aria-hidden="true">→</span></button>
            </section>
          )}
        </div>
        {auth?.user && (
          <div className="auth-nav-control" ref={accountRef}>
            <button type="button" className="account-menu-trigger" aria-label="Open account menu" aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)}>
              {auth.user.avatar ? <img className="auth-avatar auth-avatar-image" src={auth.user.avatar} alt="" /> : <span className="auth-avatar">{initials}</span>}
              <ChevronDown size={13} />
            </button>
            {accountOpen && <div className="account-dropdown" role="menu">
              <div className="account-dropdown-heading"><strong>{auth.user.name}</strong><span>{auth.user.email}</span></div>
              <button role="menuitem" type="button" onClick={() => { setAccountOpen(false); navigate('/account') }}><UserRound size={16} /> My account</button>
              {auth.syncStatus.startsWith('Sync failed') && <button role="menuitem" type="button" onClick={auth.retrySync} className="account-retry">Retry sync</button>}
              <button role="menuitem" type="button" className="account-logout" onClick={() => { setAccountOpen(false); auth.signOut() }}><LogOut size={16} /> Log out</button>
            </div>}
          </div>
        )}
      </div>
    </header>
  )
}
