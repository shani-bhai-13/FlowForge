import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Command, Focus, Keyboard, Plus, Search, X } from 'lucide-react'

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], label: 'Search tasks and projects', icon: Search, action: 'search' },
  { keys: ['N'], label: 'Create a new task', icon: Plus, action: 'new-task' },
  { keys: ['Ctrl', 'Shift', 'F'], label: 'Open Focus mode', icon: Focus, action: 'focus' },
  { keys: ['?'], label: 'Show keyboard shortcuts', icon: Keyboard, action: 'help' },
  { keys: ['Esc'], label: 'Close open dialog or menu', icon: X, action: 'escape' },
]

export default function KeyboardShortcuts() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const onOpen = () => setOpen(true)
    const onKeyDown = (event) => {
      const target = event.target
      const typing = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if (event.key === 'Escape') {
        setOpen(false)
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        navigate('/focus')
        setOpen(false)
        return
      }
      if (!typing && !event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        navigate('/tasks', { state: { openCreate: true } })
        setOpen(false)
        return
      }
      if (!typing && event.key === '?') setOpen((value) => !value)
    }
    window.addEventListener('flowforge:open-shortcuts', onOpen)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('flowforge:open-shortcuts', onOpen)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [navigate])

  useEffect(() => setOpen(false), [location.pathname])

  function runAction(action) {
    if (action === 'search') window.dispatchEvent(new Event('flowforge:open-search'))
    if (action === 'new-task') navigate('/tasks', { state: { openCreate: true } })
    if (action === 'focus') navigate('/focus')
    if (action === 'help') setOpen(true)
    if (action === 'escape') setOpen(false)
    if (action !== 'help') setOpen(false)
  }

  return open ? (
    <div className="ff-shortcuts-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
      <section className="ff-shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="ff-shortcuts-title">
        <header className="ff-shortcuts-header">
          <span className="ff-shortcuts-heading-icon"><Command size={18} /></span>
          <div className="min-w-0 flex-1"><h2 id="ff-shortcuts-title">Keyboard shortcuts</h2><p>Move around FlowForge without slowing down.</p></div>
          <button type="button" className="ff-shortcuts-close" aria-label="Close keyboard shortcuts" onClick={() => setOpen(false)}><X size={17} /></button>
        </header>
        <div className="ff-shortcuts-list">
          {SHORTCUTS.map(({ keys, label, icon: Icon, action }) => (
            <button type="button" key={action} className="ff-shortcut-row" onClick={() => runAction(action)}>
              <span className="ff-shortcut-icon"><Icon size={16} /></span>
              <span className="ff-shortcut-label">{label}</span>
              <span className="ff-shortcut-keys">{keys.map((key) => <kbd key={key}>{key}</kbd>)}</span>
              <ArrowRight size={14} className="ff-shortcut-arrow" />
            </button>
          ))}
        </div>
        <footer className="ff-shortcuts-footer"><span>Tip: press <kbd>?</kbd> any time to reopen this panel.</span><button type="button" onClick={() => setOpen(false)}>Got it</button></footer>
      </section>
    </div>
  ) : null
}
