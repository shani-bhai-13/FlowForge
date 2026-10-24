import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Coffee, Pause, Play, RotateCcw, Sparkles, Target, Timer, Zap } from 'lucide-react'
import { useWorkspaceStore } from '../store/workspaceStore'

const MODES = {
  focus: { label: 'Focus session', minutes: 25, icon: Target, description: 'One task. One clear goal. Protect your attention.' },
  short: { label: 'Short break', minutes: 5, icon: Coffee, description: 'Step away from the screen and reset your attention.' },
  long: { label: 'Long break', minutes: 15, icon: Coffee, description: 'Take a proper break after a few focused sessions.' },
}
const STORAGE_KEY = 'flowforge-focus-sessions-v1'

function readSessions() {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY) || 0)
    return Number.isFinite(value) && value >= 0 ? value : 0
  } catch {
    return 0
  }
}

export default function FocusPage() {
  const tasks = useWorkspaceStore((state) => state.tasks || [])
  const setTaskStatus = useWorkspaceStore((state) => state.setTaskStatus)
  const [mode, setMode] = useState('focus')
  const [remaining, setRemaining] = useState(MODES.focus.minutes * 60)
  const [running, setRunning] = useState(false)
  const [sessions, setSessions] = useState(readSessions)
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [notice, setNotice] = useState('')
  const remainingRef = useRef(remaining)
  remainingRef.current = remaining

  const openTasks = useMemo(() => tasks.filter((task) => task.status !== 'done'), [tasks])
  const selectedTask = openTasks.find((task) => task.id === selectedTaskId)
  const total = MODES[mode].minutes * 60
  const progress = total > 0 ? (total - remaining) / total : 0
  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0')
  const seconds = String(remaining % 60).padStart(2, '0')
  const ModeIcon = MODES[mode].icon

  useEffect(() => {
    if (!running) return undefined
    const interval = window.setInterval(() => {
      const next = Math.max(0, remainingRef.current - 1)
      remainingRef.current = next
      setRemaining(next)
      if (next === 0) {
        window.clearInterval(interval)
        setRunning(false)
        if (mode === 'focus') {
          setSessions((value) => {
            const count = value + 1
            try { localStorage.setItem(STORAGE_KEY, String(count)) } catch { /* Storage can be unavailable in private browsing. */ }
            return count
          })
          setNotice('Focus session complete — take a well-earned break.')
        } else {
          setNotice('Break complete — ready when you are.')
        }
      }
    }, 1000)
    return () => window.clearInterval(interval)
  }, [running, mode])

  function changeMode(nextMode) {
    setRunning(false)
    setMode(nextMode)
    setRemaining(MODES[nextMode].minutes * 60)
    remainingRef.current = MODES[nextMode].minutes * 60
    setNotice('')
  }

  function resetTimer() {
    setRunning(false)
    setRemaining(total)
    remainingRef.current = total
    setNotice('Timer reset.')
  }

  function toggleTimer() {
    if (remaining === 0) { setRemaining(total); remainingRef.current = total }
    setNotice('')
    setRunning((value) => !value)
  }

  function completeSelectedTask() {
    if (!selectedTask) return
    try {
      setTaskStatus(selectedTask.id, 'done')
      setSelectedTaskId('')
      setNotice(`Completed: ${selectedTask.title}`)
    } catch {
      setNotice('Could not update this task. Please try again.')
    }
  }

  return (
    <div className="focus-page page-enter space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/dashboard" className="mb-4 inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--app-text)]"><ArrowLeft size={15} /> Back to dashboard</Link>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[.2em] text-[var(--accent)]">Deep work studio</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Focus mode</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">Create a little space for your best work. Choose a task, start a session, and let the timer protect your focus.</p>
        </div>
        <div className="focus-session-count"><span className="focus-session-icon"><Zap size={18} /></span><span><strong>{sessions}</strong><small>Focus sessions completed</small></span></div>
      </div>

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.65fr)]">
        <section className="focus-timer-panel rounded-3xl border p-5 sm:p-8" aria-label="Focus timer">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold"><ModeIcon size={14} /> {MODES[mode].label}</div>
            <span className={`focus-live-status ${running ? 'is-running' : ''}`}><span />{running ? 'Session in progress' : 'Ready when you are'}</span>
          </div>

          <div className="focus-clock-wrap">
            <svg className="focus-ring" viewBox="0 0 240 240" aria-hidden="true">
              <circle className="focus-ring-track" cx="120" cy="120" r="105" />
              <circle className="focus-ring-progress" cx="120" cy="120" r="105" strokeDasharray={2 * Math.PI * 105} strokeDashoffset={2 * Math.PI * 105 * (1 - progress)} />
            </svg>
            <div className="focus-clock-copy" aria-live="polite"><span className="focus-clock-time">{minutes}:{seconds}</span><span className="focus-clock-caption">{running ? 'Stay in the zone' : remaining === 0 ? 'Session complete' : 'Time to focus'}</span></div>
          </div>

          <div className="mx-auto flex max-w-sm flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={toggleTimer} className="focus-primary-button">{running ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}{running ? 'Pause session' : remaining === 0 ? 'Start again' : 'Start focus'}</button>
            <button type="button" onClick={resetTimer} className="focus-secondary-button" aria-label="Reset timer"><RotateCcw size={16} /> Reset</button>
          </div>
          <p className="mt-5 text-center text-sm text-[var(--text-muted)]">{MODES[mode].description}</p>
          {notice && <p className="focus-notice" role="status"><Sparkles size={15} />{notice}</p>}

          <div className="focus-mode-tabs" aria-label="Timer duration">
            {Object.entries(MODES).map(([key, item]) => <button key={key} type="button" onClick={() => changeMode(key)} className={mode === key ? 'is-active' : ''} aria-pressed={mode === key}><span>{item.label}</span><small>{item.minutes} min</small></button>)}
          </div>
        </section>

        <aside className="focus-side-panel space-y-5">
          <section className="rounded-3xl border p-5 sm:p-6" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="mb-4 flex items-center gap-3"><span className="focus-side-icon"><Target size={18} /></span><div><h2 className="font-bold">Your focus task</h2><p className="mt-0.5 text-xs text-[var(--text-muted)]">Choose what matters right now</p></div></div>
            <label htmlFor="focus-task" className="mb-2 block text-xs font-semibold text-[var(--text-muted)]">Working on</label>
            <select id="focus-task" value={selectedTaskId} onChange={(event) => setSelectedTaskId(event.target.value)} className="focus-task-select w-full rounded-xl border px-3 py-3 text-sm">
              <option value="">Select a task (optional)</option>
              {openTasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
            </select>
            {selectedTask ? <div className="focus-selected-task mt-4"><span className="focus-task-dot" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{selectedTask.title}</p><p className="mt-1 text-xs capitalize text-[var(--text-muted)]">{selectedTask.priority || 'medium'} priority · {(selectedTask.status || 'todo').replace('-', ' ')}</p></div><Link to={`/tasks/${selectedTask.id}`} aria-label="Open selected task" className="text-sm font-semibold text-[var(--accent)]">Open</Link></div> : <p className="mt-3 text-xs leading-5 text-[var(--text-muted)]">Pick one task to keep your session intentional. You can still use the timer without selecting one.</p>}
            {selectedTask && <button type="button" onClick={completeSelectedTask} className="focus-complete-task mt-4 w-full"><CheckCircle2 size={16} /> Mark task complete</button>}
          </section>

          <section className="focus-guidance rounded-3xl border p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-3"><span className="focus-side-icon"><Sparkles size={18} /></span><div><h2 className="font-bold">A simple focus ritual</h2><p className="mt-0.5 text-xs text-[var(--text-muted)]">Small habits, better output</p></div></div>
            <ul className="space-y-4">{[['01', 'Define one outcome', 'Know what “done” means before you begin.'], ['02', 'Remove distractions', 'Close extra tabs and silence non-essential alerts.'], ['03', 'Take your break', 'Rest your eyes and stretch between sessions.']].map(([number, title, description]) => <li key={number} className="flex gap-3"><span className="focus-step-number">{number}</span><div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{description}</p></div></li>)}</ul>
          </section>
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4" style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}><p className="text-sm text-[var(--text-muted)]"><Timer size={16} className="mr-2 inline" />Standard Pomodoro rhythm: 25 minutes of focus, then a short break.</p><Link to="/tasks" className="text-sm font-bold text-[var(--accent)] hover:underline">Review all tasks →</Link></div>
    </div>
  )
}
