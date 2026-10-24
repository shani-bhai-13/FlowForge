
import { useMemo, useRef, useState } from 'react'
import {
  Settings2,
  Palette,
  SlidersHorizontal,
  Database,
  Download,
  Upload,
  RotateCcw,
  Check,
  Sun,
  Moon,
  Monitor,
  Sparkles,
  ShieldCheck,
  FolderKanban,
  ListTodo,
  HardDrive,
  Info,
} from 'lucide-react'
import { useWorkspaceStore } from '../store/workspaceStore'
import { readWorkspaceBackup } from '../utils/backup'

const panelStyle = {
  background: 'var(--surface)',
  borderColor: 'var(--border)',
}

const mutedText = { color: 'var(--text-muted)' }

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          background: 'var(--surface-muted)',
          color: 'var(--accent)',
        }}
      >
        <Icon size={19} />
      </div>

      <div>
        <h2
          className="text-base font-semibold"
          style={{ color: 'var(--app-text)' }}
        >
          {title}
        </h2>
        <p className="mt-1 text-sm leading-6" style={mutedText}>
          {description}
        </p>
      </div>
    </div>
  )
}

function SettingRow({
  title,
  description,
  children,
  last = false,
}) {
  return (
    <div
      className={`flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between ${
        last ? '' : 'border-b'
      }`}
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="min-w-0">
        <p
          className="text-sm font-medium"
          style={{ color: 'var(--app-text)' }}
        >
          {title}
        </p>
        <p className="mt-1 max-w-xl text-sm leading-6" style={mutedText}>
          {description}
        </p>
      </div>

      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        background: checked ? 'var(--accent)' : 'var(--border)',
      }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform"
        style={{
          transform: checked ? 'translateX(22px)' : 'translateX(4px)',
        }}
      />
    </button>
  )
}

function PreferenceCard({
  active,
  icon: Icon,
  title,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="relative rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2"
      style={{
        background: active
          ? 'var(--surface-muted)'
          : 'var(--surface)',
        borderColor: active ? 'var(--accent)' : 'var(--border)',
        boxShadow: active
          ? '0 0 0 1px var(--accent)'
          : '0 1px 2px rgba(0,0,0,0.02)',
      }}
    >
      {active && (
        <span
          className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          <Check size={12} />
        </span>
      )}

      <span
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
        style={{
          background: 'var(--surface-muted)',
          color: 'var(--accent)',
        }}
      >
        <Icon size={19} />
      </span>

      <span
        className="block text-sm font-semibold"
        style={{ color: 'var(--app-text)' }}
      >
        {title}
      </span>
      <span className="mt-1 block text-xs leading-5" style={mutedText}>
        {description}
      </span>
    </button>
  )
}

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <div
      className="rounded-2xl border p-4 sm:p-5"
      style={panelStyle}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm" style={mutedText}>
          {label}
        </span>
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl"
          style={{
            background: 'var(--surface-muted)',
            color: 'var(--accent)',
          }}
        >
          <Icon size={18} />
        </span>
      </div>

      <p
        className="mt-4 text-2xl font-semibold tracking-tight"
        style={{ color: 'var(--app-text)' }}
      >
        {value}
      </p>
      <p className="mt-1 text-xs" style={mutedText}>
        {detail}
      </p>
    </div>
  )
}

export default function SettingsPage() {
  const tasks = useWorkspaceStore((state) => state.tasks ?? [])
  const projects = useWorkspaceStore((state) => state.projects ?? [])
  const activities = useWorkspaceStore((state) => state.activities ?? [])
  const preferences = useWorkspaceStore((state) => state.preferences ?? {})
  const updatePreferences = useWorkspaceStore(
    (state) => state.updatePreferences,
  )
  const resetDemoData = useWorkspaceStore((state) => state.resetDemoData)
  const replaceWorkspace = useWorkspaceStore((state) => state.replaceWorkspace)
  const importInputRef = useRef(null)

  const [feedback, setFeedback] = useState('')
  const [resetting, setResetting] = useState(false)

  const theme = preferences.theme === 'dark' ? 'dark' : 'light'

  const stats = useMemo(() => {
    const completed = tasks.filter((task) => task.status === 'done').length
    const overdue = tasks.filter((task) => {
      if (!task.dueDate || task.status === 'done') return false
      const due = new Date(`${task.dueDate}T23:59:59`)
      return !Number.isNaN(due.getTime()) && due < new Date()
    }).length

    return {
      totalTasks: tasks.length,
      completed,
      overdue,
      projects: projects.length,
    }
  }, [tasks, projects])

  const savePreference = (key, value, message = 'Preference saved') => {
    updatePreferences({ [key]: value })
    setFeedback(message)
  }

  const exportWorkspace = () => {
    try {
      const payload = {
        app: 'FlowForge',
        formatVersion: 1,
        exportedAt: new Date().toISOString(),
        tasks,
        projects,
        activities,
        preferences,
      }

      const blob = new Blob(
        [JSON.stringify(payload, null, 2)],
        { type: 'application/json' },
      )
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const date = new Date().toISOString().slice(0, 10)

      link.href = url
      link.download = `flowforge-backup-${date}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      // Keep the object URL alive until the browser has started the download.
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)

      setFeedback('Workspace backup exported successfully')
    } catch (error) {
      console.error('FlowForge export failed:', error)
      setFeedback('Export failed. Please try again.')
    }
  }

  const handleImport = async (event) => {
    const file = event.target.files?.[0]
    // Allow choosing the same file again after a validation error.
    event.target.value = ''
    if (!file) return

    try {
      const workspace = await readWorkspaceBackup(file)
      const confirmed = window.confirm(
        `Restore this backup? It contains ${workspace.tasks.length} tasks and ${workspace.projects.length} projects. Your current workspace will be replaced. Export a backup first if you need to keep it.`,
      )
      if (!confirmed) return
      replaceWorkspace(workspace)
      setFeedback('Backup restored successfully. Your workspace is being synced if you are signed in.')
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not restore this backup.')
    }
  }

  const handleReset = () => {
    const confirmed = window.confirm(
      'Reset your current workspace to the demo data? If you are signed in, this change will also sync to your account. Export a backup first if you need to keep your current data.',
    )

    if (!confirmed) return

    setResetting(true)

    try {
      resetDemoData()
      setFeedback('Demo workspace has been reset')
    } catch (error) {
      console.error('FlowForge reset failed:', error)
      setFeedback('Reset failed. Please try again.')
    } finally {
      setResetting(false)
    }
  }

  const clearFeedback = () => setFeedback('')

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--accent)',
            }}
          >
            <Settings2 size={14} />
            Workspace preferences
          </div>

          <h1
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: 'var(--app-text)' }}
          >
            Settings
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 sm:text-base" style={mutedText}>
            Make FlowForge work the way you do. Manage appearance, preferences,
            and workspace backups.
          </p>
        </div>

        <div
          className="flex w-fit items-center gap-2 rounded-xl border px-3 py-2 text-xs"
          style={panelStyle}
        >
          <ShieldCheck size={16} style={{ color: 'var(--accent)' }} />
          <span style={mutedText}>Private workspace</span>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--app-text)',
          }}
        >
          <span className="flex items-center gap-2">
            <Check size={16} style={{ color: 'var(--accent)' }} />
            {feedback}
          </span>
          <button
            type="button"
            onClick={clearFeedback}
            className="rounded-lg px-2 py-1 text-xs"
            style={mutedText}
          >
            Dismiss
          </button>
        </div>
      )}

      <section>
        <SectionHeading
          icon={Monitor}
          title="Workspace overview"
          description="A quick snapshot of your current tasks and projects."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={ListTodo}
            label="Total tasks"
            value={stats.totalTasks}
            detail={`${stats.completed} completed`}
          />
          <StatCard
            icon={Check}
            label="Completion"
            value={
              stats.totalTasks
                ? `${Math.round((stats.completed / stats.totalTasks) * 100)}%`
                : '0%'
            }
            detail="Based on current tasks"
          />
          <StatCard
            icon={FolderKanban}
            label="Projects"
            value={stats.projects}
            detail="In your workspace"
          />
          <StatCard
            icon={HardDrive}
            label="Overdue tasks"
            value={stats.overdue}
            detail="Uncompleted past-due tasks"
          />
        </div>
      </section>

      <section
        className="rounded-2xl border p-5 sm:p-6"
        style={panelStyle}
      >
        <SectionHeading
          icon={Palette}
          title="Appearance"
          description="Choose the look that feels right for your workflow."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PreferenceCard
            active={theme === 'light'}
            icon={Sun}
            title="Light mode"
            description="A clean, bright workspace for daytime use."
            onClick={() => savePreference('theme', 'light', 'Light theme enabled')}
          />
          <PreferenceCard
            active={theme === 'dark'}
            icon={Moon}
            title="Dark mode"
            description="A calmer, darker interface for low-light environments."
            onClick={() => savePreference('theme', 'dark', 'Dark theme enabled')}
          />
        </div>

        <div className="mt-4 flex items-start gap-2 text-xs leading-5" style={mutedText}>
          <Info size={15} className="mt-0.5 shrink-0" />
          Theme preferences are saved with this workspace. Changes sync to your account when you are signed in.
        </div>
      </section>

      <section
        className="rounded-2xl border p-5 sm:p-6"
        style={panelStyle}
      >
        <SectionHeading
          icon={SlidersHorizontal}
          title="Preferences"
          description="Fine-tune the interface to suit your personal workflow."
        />

        <SettingRow
          title="Compact mode"
          description="Use a denser layout to see more content on screen."
        >
          <Toggle
            label="Compact mode"
            checked={Boolean(preferences.compactMode)}
            onChange={(value) => savePreference('compactMode', value)}
          />
        </SettingRow>

        <SettingRow
          title="Interface animations"
          description="Enable or reduce non-essential motion across the workspace."
        >
          <Toggle
            label="Interface animations"
            checked={preferences.animations !== false}
            onChange={(value) => savePreference('animations', value)}
          />
        </SettingRow>

        <SettingRow
          title="Show completed tasks"
          description="Keep completed tasks visible in task lists by default."
        >
          <Toggle
            label="Show completed tasks"
            checked={preferences.showCompletedTasks !== false}
            onChange={(value) => savePreference('showCompletedTasks', value)}
          />
        </SettingRow>

        <SettingRow
          title="Default task view"
          description="Choose which task view you prefer to open first."
          last
        >
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'list', label: 'List' },
              { value: 'board', label: 'Board' },
              { value: 'calendar', label: 'Calendar' },
            ].map((option) => {
              const active =
                (preferences.defaultTaskView || 'list') === option.value

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    savePreference('defaultTaskView', option.value)
                  }
                  className="rounded-xl border px-3 py-2 text-xs font-medium transition-colors"
                  style={{
                    background: active
                      ? 'var(--surface-muted)'
                      : 'var(--surface)',
                    borderColor: active
                      ? 'var(--accent)'
                      : 'var(--border)',
                    color: 'var(--app-text)',
                  }}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </SettingRow>
      </section>

      <section
        className="rounded-2xl border p-5 sm:p-6"
        style={panelStyle}
      >
        <SectionHeading
          icon={Database}
          title="Your data"
          description="Export a backup, restore a previous backup, or reset the workspace to demo data."
        />

        <div
          className="rounded-xl border p-4 sm:p-5"
          style={{
            background: 'var(--surface-muted)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--accent)',
                }}
              >
                <Download size={19} />
              </span>
              <div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: 'var(--app-text)' }}
                >
                  Export workspace backup
                </h3>
                <p className="mt-1 max-w-xl text-sm leading-6" style={mutedText}>
                  Download your tasks, projects, activity history, and preferences as a JSON
                  file. Keep it somewhere safe.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={exportWorkspace}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: 'var(--accent)' }}
            >
              <Download size={16} />
              Export JSON
            </button>
          </div>
        </div>

        <div
          className="mt-4 rounded-xl border p-4 sm:p-5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: 'var(--surface-muted)', color: 'var(--accent)' }}>
                <Upload size={19} />
              </span>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--app-text)' }}>Restore workspace backup</h3>
                <p className="mt-1 max-w-xl text-sm leading-6" style={mutedText}>
                  Import a FlowForge JSON backup up to 5 MB. The file is validated before your current workspace is replaced.
                </p>
              </div>
            </div>
            <input ref={importInputRef} type="file" accept=".json,application/json" onChange={handleImport} className="hidden" aria-label="Choose FlowForge backup file" />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-black/5"
              style={{ borderColor: 'var(--border)', color: 'var(--app-text)' }}
            >
              <Upload size={16} />
              Import JSON
            </button>
          </div>
        </div>

        <div
          className="mt-4 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
              <RotateCcw size={19} />
            </span>
            <div>
              <h3
                className="text-sm font-semibold"
                style={{ color: 'var(--app-text)' }}
              >
                Reset demo workspace
              </h3>
              <p className="mt-1 max-w-xl text-sm leading-6" style={mutedText}>
                Replace the current workspace with the demo tasks and projects. If signed in, the reset will sync to your account.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-500 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={16} />
            {resetting ? 'Resetting…' : 'Reset demo data'}
          </button>
        </div>

        <p className="mt-4 text-xs leading-5" style={mutedText}>
          <ShieldCheck size={14} className="mr-1 inline-block align-text-bottom" />
          When signed in, workspace changes are synced to your account. Backups are local JSON files; keep them in a safe place. Restoring a backup replaces the current workspace.
        </p>
      </section>

      <footer
        className="flex flex-col gap-2 border-t pt-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{
              background: 'var(--surface-muted)',
              color: 'var(--accent)',
            }}
          >
            <Sparkles size={16} />
          </span>
          <span
            className="text-sm font-semibold"
            style={{ color: 'var(--app-text)' }}
          >
            FlowForge
          </span>
          <span className="text-xs" style={mutedText}>
            Workspace settings
          </span>
        </div>

        <span className="text-xs" style={mutedText}>
          Preferences are saved with this workspace and synced to your account when signed in.
        </span>
      </footer>
    </main>
  )
}
