import { Activity, CalendarDays, CircleHelp, FolderKanban, Gauge, Layers3, LayoutDashboard, ListTodo, Settings, Sparkles, X, ArrowUpRight, Timer } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'

const primaryLinks = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'My Tasks', path: '/tasks', icon: ListTodo },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Board', path: '/board', icon: Layers3 },
  { label: 'Calendar', path: '/calendar', icon: CalendarDays },
  { label: 'Focus mode', path: '/focus', icon: Timer },
]
const secondaryLinks = [
  { label: 'Activity', path: '/activity', icon: Activity },
  { label: 'Settings', path: '/settings', icon: Settings },
]

function NavigationGroup({ title, links, collapsed, onClose }) {
  return <div className="mb-7">
    <p className={`nav-group-label mb-3 px-3 ${collapsed ? 'lg:hidden' : ''}`}>{title}</p>
    <nav aria-label={title} className="space-y-1">
      {links.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} onClick={onClose} title={collapsed ? label : undefined} end={path === '/tasks' || path === '/projects'} className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}>
        <span className="sidebar-icon"><Icon size={18} strokeWidth={1.9} /></span><span className={collapsed ? 'lg:hidden' : ''}>{label}</span>{label === 'My Tasks' && <span className={`nav-link-end ${collapsed ? 'lg:hidden' : ''}`}><span /></span>}
      </NavLink>)}
    </nav>
  </div>
}

export default function Sidebar({ collapsed, mobileOpen, onClose }) {
  const navigate = useNavigate()
  const auth = useAuth()
  const displayName = auth?.user?.name || 'Zeeshan Ahmad'
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const openQuickTask = () => {
    onClose()
    navigate('/tasks', { state: { openCreate: true } })
  }

  return <>
    {mobileOpen && <button type="button" aria-label="Close navigation overlay" className="sidebar-mobile-scrim lg:hidden" onClick={onClose} />}
    <aside aria-label="Application sidebar" className={`app-sidebar fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ${collapsed ? 'w-[84px]' : 'w-[252px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
      <div className="sidebar-brand flex h-[76px] shrink-0 items-center justify-between px-5">
        <NavLink to="/dashboard" onClick={onClose} aria-label="FlowForge home" className="flex min-w-0 items-center gap-3">
          <span className="brand-mark"><Gauge size={22} strokeWidth={2.2} /></span>
          <span className={collapsed ? 'lg:hidden' : ''}><span className="block text-[17px] font-extrabold tracking-[-0.045em]">FlowForge<span className="brand-period">.</span></span><span className="brand-caption">WORKSPACE OS</span></span>
        </NavLink>
        <button type="button" aria-label="Close navigation" onClick={onClose} className="icon-button sidebar-close-button lg:hidden"><X size={18} /></button>
      </div>

      <div className="sidebar-content flex-1 overflow-y-auto px-3 py-6">
        <NavigationGroup title="Workspace" links={primaryLinks} collapsed={collapsed} onClose={onClose} />
        <div className="sidebar-divider mb-6" />
        <NavigationGroup title="Your space" links={secondaryLinks} collapsed={collapsed} onClose={onClose} />
      </div>

      <div className={`sidebar-footer shrink-0 p-3 ${collapsed ? 'lg:px-2' : ''}`}>
        <button type="button" onClick={openQuickTask} title={collapsed ? 'Create a task' : undefined} className={`sidebar-upgrade w-full text-left ${collapsed ? 'lg:justify-center lg:px-1' : ''}`}>
          <span className="upgrade-icon"><Sparkles size={16} /></span>
          <span className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}><span className="block text-xs font-bold">Make work flow</span><span className="mt-1 block text-[10px] leading-4">Small steps. Real progress.</span></span>
          <ArrowUpRight size={14} className={`shrink-0 text-[var(--text-subtle)] ${collapsed ? 'lg:hidden' : ''}`} />
        </button>
        <div className={`sidebar-profile mt-3 flex items-center gap-3 rounded-xl p-2.5 ${collapsed ? 'lg:justify-center' : ''}`}>
          <div className="auth-avatar shrink-0">{initials || 'ZA'}</div>
          <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}><p className="truncate text-xs font-semibold">{displayName}</p><p className="mt-0.5 truncate text-[10px] text-[var(--text-subtle)]">Workspace owner</p></div>
          <CircleHelp size={15} aria-label="Your workspace profile" className={`shrink-0 text-[var(--text-subtle)] ${collapsed ? 'lg:hidden' : ''}`} />
        </div>
      </div>
    </aside>
  </>
}
