import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Search,
  CheckCircle2,
  CirclePlus,
  Pencil,
  Trash2,
  MessageCircle,
  FolderKanban,
  CheckCheck,
  Clock3,
  CalendarDays,
  ArrowUpRight,
  Filter,
  History,
  Sparkles,
  X,
  Inbox,
} from 'lucide-react'

import { useWorkspaceStore } from '../store/workspaceStore'

const FILTERS = [
  { id: 'all', label: 'All activity' },
  { id: 'task', label: 'Tasks' },
  { id: 'project', label: 'Projects' },
  { id: 'comment', label: 'Comments' },
]

const ACTION_STYLES = {
  create: {
    label: 'Created',
    color: '#2DAA85',
    background: 'rgba(45,170,133,.13)',
    Icon: CirclePlus,
  },
  add: {
    label: 'Added',
    color: '#2DAA85',
    background: 'rgba(45,170,133,.13)',
    Icon: CirclePlus,
  },
  complete: {
    label: 'Completed',
    color: '#2DAA85',
    background: 'rgba(45,170,133,.13)',
    Icon: CheckCircle2,
  },
  done: {
    label: 'Completed',
    color: '#2DAA85',
    background: 'rgba(45,170,133,.13)',
    Icon: CheckCheck,
  },
  update: {
    label: 'Updated',
    color: '#6685F5',
    background: 'rgba(102,133,245,.13)',
    Icon: Pencil,
  },
  edit: {
    label: 'Edited',
    color: '#6685F5',
    background: 'rgba(102,133,245,.13)',
    Icon: Pencil,
  },
  delete: {
    label: 'Deleted',
    color: '#E56C78',
    background: 'rgba(229,108,120,.13)',
    Icon: Trash2,
  },
  remove: {
    label: 'Removed',
    color: '#E56C78',
    background: 'rgba(229,108,120,.13)',
    Icon: Trash2,
  },
  comment: {
    label: 'Comment',
    color: '#A16BE0',
    background: 'rgba(161,107,224,.13)',
    Icon: MessageCircle,
  },
  status: {
    label: 'Status changed',
    color: '#D99A38',
    background: 'rgba(217,154,56,.13)',
    Icon: Clock3,
  },
  project: {
    label: 'Project',
    color: '#A16BE0',
    background: 'rgba(161,107,224,.13)',
    Icon: FolderKanban,
  },
}

function normalizeText(value) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  if (typeof value === 'object') {
    return String(value.name || value.title || value.label || '')
  }
  return ''
}

function getAction(activity) {
  const raw = String(
    activity.action ||
    activity.type ||
    activity.event ||
    activity.verb ||
    'update',
  ).toLowerCase()

  if (raw.includes('comment')) return 'comment'
  if (raw.includes('delete') || raw.includes('remove')) {
    return raw.includes('remove') ? 'remove' : 'delete'
  }
  if (
    raw.includes('complete') ||
    raw.includes('finish') ||
    raw.includes('done')
  ) {
    return 'complete'
  }
  if (raw.includes('create') || raw.includes('add')) {
    return raw.includes('add') ? 'add' : 'create'
  }
  if (raw.includes('status') || raw.includes('move')) return 'status'
  if (raw.includes('edit')) return 'edit'
  return 'update'
}

function getEntityType(activity) {
  const raw = String(
    activity.entityType ||
    activity.targetType ||
    activity.resourceType ||
    activity.entity ||
    '',
  ).toLowerCase()

  if (raw.includes('project')) return 'project'
  if (raw.includes('comment')) return 'comment'
  return 'task'
}

function getActivityDate(activity) {
  const value =
    activity.createdAt ||
    activity.timestamp ||
    activity.date ||
    activity.updatedAt ||
    activity.time

  if (!value) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function getActivityTitle(activity) {
  return (
    normalizeText(activity.title) ||
    normalizeText(activity.entityName) ||
    normalizeText(activity.targetName) ||
    normalizeText(activity.taskTitle) ||
    normalizeText(activity.projectName) ||
    normalizeText(activity.name) ||
    normalizeText(activity.description) ||
    'Workspace activity'
  )
}

function getActivityDescription(activity, action, entityType) {
  const explicit =
    normalizeText(activity.message) ||
    normalizeText(activity.summary) ||
    normalizeText(activity.details)

  if (explicit) return explicit

  const target = getActivityTitle(activity)
  const entity =
    entityType === 'project'
      ? 'project'
      : entityType === 'comment'
        ? 'comment'
        : 'task'

  const messages = {
    create: `Created ${entity}: ${target}`,
    add: `Added ${entity}: ${target}`,
    complete: `Completed ${entity}: ${target}`,
    done: `Completed ${entity}: ${target}`,
    update: `Updated ${entity}: ${target}`,
    edit: `Edited ${entity}: ${target}`,
    delete: `Deleted ${entity}: ${target}`,
    remove: `Removed ${entity}: ${target}`,
    comment: `Added a comment to ${target}`,
    status: `Changed the status of ${target}`,
  }

  return messages[action] || `Updated ${entity}: ${target}`
}

function getRelativeTime(date) {
  if (!date) return 'Date unavailable'

  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const absolute = Math.abs(seconds)

  if (absolute < 60) {
    return seconds > 0 ? 'In a moment' : 'Just now'
  }

  const minutes = Math.round(seconds / 60)
  if (Math.abs(minutes) < 60) {
    return minutes < 0
      ? `${Math.abs(minutes)}m ago`
      : `In ${minutes}m`
  }

  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) {
    return hours < 0
      ? `${Math.abs(hours)}h ago`
      : `In ${hours}h`
  }

  const days = Math.round(hours / 24)
  if (Math.abs(days) < 7) {
    return days < 0
      ? `${Math.abs(days)}d ago`
      : `In ${days}d`
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function getDateGroup(date) {
  if (!date) return 'Date unavailable'

  const now = new Date()
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  )
  const target = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  )

  const days = Math.round(
    (today.getTime() - target.getTime()) / 86400000,
  )

  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days > 1 && days < 7) return 'Earlier this week'

  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function getTargetUrl(activity, entityType) {
  const taskId =
    activity.taskId ||
    (entityType === 'task' ? activity.entityId : null) ||
    (entityType === 'task' ? activity.targetId : null)

  const projectId =
    activity.projectId ||
    (entityType === 'project' ? activity.entityId : null) ||
    (entityType === 'project' ? activity.targetId : null)

  if (taskId) return `/tasks/${taskId}`
  if (projectId) return '/projects'

  return null
}

function ActivityRow({ item, onOpen }) {
  const style = ACTION_STYLES[item.action] || ACTION_STYLES.update
  const Icon = style.Icon

  return (
    <article className="group relative flex gap-3 sm:gap-4">
      <div
        className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          color: style.color,
          background: style.background,
        }}
      >
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition hover:border-violet-400/40 sm:p-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[var(--app-text)]">
                {item.title}
              </span>

              <span
                className="rounded-md px-2 py-0.5 text-[9px] font-bold"
                style={{
                  color: style.color,
                  background: style.background,
                }}
              >
                {style.label}
              </span>
            </div>

            <p className="mt-1.5 break-words text-xs leading-5 text-[var(--text-muted)]">
              {item.description}
            </p>
          </div>

          <span className="shrink-0 text-[10px] font-medium text-[var(--text-subtle)]">
            {getRelativeTime(item.date)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-500/10 text-[10px] font-extrabold text-violet-500">
              {item.actor.slice(0, 1).toUpperCase()}
            </span>
            <span className="text-[10px] font-medium text-[var(--text-muted)]">
              {item.actor}
            </span>
            <span className="text-[var(--text-subtle)]">·</span>
            <span className="text-[10px] text-[var(--text-subtle)]">
              {item.date
                ? new Intl.DateTimeFormat('en', {
                    hour: 'numeric',
                    minute: '2-digit',
                  }).format(item.date)
                : 'Time unavailable'}
            </span>
          </div>

          {item.url && (
            <button
              type="button"
              onClick={() => onOpen(item.url)}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-500 opacity-100 transition hover:text-violet-400 sm:opacity-0 sm:group-hover:opacity-100"
            >
              View details
              <ArrowUpRight size={12} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default function ActivityPage() {
  const navigate = useNavigate()

  const activities = useWorkspaceStore(
    (state) => state.activities || [],
  )
  const tasks = useWorkspaceStore((state) => state.tasks || [])
  const projects = useWorkspaceStore((state) => state.projects || [])

  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')

  const normalizedActivities = useMemo(() => {
    const records = Array.isArray(activities) ? activities : []

    return records
      .map((activity, index) => {
        const action = getAction(activity)
        const entityType = getEntityType(activity)
        const date = getActivityDate(activity)
        const actor =
          normalizeText(activity.actor) ||
          normalizeText(activity.userName) ||
          normalizeText(activity.author) ||
          'You'

        return {
          id: activity.id || `${action}-${index}`,
          original: activity,
          action,
          entityType,
          date,
          actor,
          title: getActivityTitle(activity),
          description: getActivityDescription(
            activity,
            action,
            entityType,
          ),
          url: getTargetUrl(activity, entityType),
        }
      })
      .sort((a, b) => {
        if (!a.date && !b.date) return 0
        if (!a.date) return 1
        if (!b.date) return -1
        return b.date.getTime() - a.date.getTime()
      })
  }, [activities])

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase()

    return normalizedActivities.filter((item) => {
      const matchesSearch =
        !query ||
        [
          item.title,
          item.description,
          item.actor,
          item.action,
          item.entityType,
        ].some((value) => value.toLowerCase().includes(query))

      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'task' &&
          item.entityType === 'task') ||
        (activeFilter === 'project' &&
          item.entityType === 'project') ||
        (activeFilter === 'comment' &&
          item.entityType === 'comment')

      return matchesSearch && matchesFilter
    })
  }, [normalizedActivities, search, activeFilter])

  const groupedActivities = useMemo(() => {
    const groups = []

    filteredActivities.forEach((item) => {
      const label = getDateGroup(item.date)
      let group = groups.find((entry) => entry.label === label)

      if (!group) {
        group = { label, items: [] }
        groups.push(group)
      }

      group.items.push(item)
    })

    return groups
  }, [filteredActivities])

  const taskEvents = normalizedActivities.filter(
    (item) => item.entityType === 'task',
  ).length

  const projectEvents = normalizedActivities.filter(
    (item) => item.entityType === 'project',
  ).length

  const completionEvents = normalizedActivities.filter(
    (item) =>
      item.action === 'complete' || item.action === 'done',
  ).length

  const totalTasks = tasks.length
  const totalProjects = projects.length

  return (
    <div className="min-h-full space-y-6 pb-8">
      {/* Heading */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-violet-500/[0.10] blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                <Activity size={17} />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-500">
                Workspace / History
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--app-text)] sm:text-3xl">
              Activity
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              Follow your workspace changes and see what has been
              happening across your work.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/70 p-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
              <History size={20} />
            </span>
            <div>
              <p className="text-xl font-extrabold text-[var(--app-text)]">
                {normalizedActivities.length}
              </p>
              <p className="text-[10px] font-medium text-[var(--text-muted)]">
                Recorded events
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-4">
          {[
            {
              label: 'Recorded events',
              value: normalizedActivities.length,
              color: '#A16BE0',
              Icon: Activity,
            },
            {
              label: 'Task events',
              value: taskEvents,
              color: '#6685F5',
              Icon: CheckCircle2,
            },
            {
              label: 'Project events',
              value: projectEvents,
              color: '#D99A38',
              Icon: FolderKanban,
            },
            {
              label: 'Completions',
              value: completionEvents,
              color: '#2DAA85',
              Icon: CheckCheck,
            },
          ].map((item) => {
            const Icon = item.Icon

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium text-[var(--text-muted)] sm:text-[11px]">
                    {item.label}
                  </span>
                  <Icon size={15} style={{ color: item.color }} />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[var(--app-text)]">
                  {item.value}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search activity..."
              aria-label="Search activity"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] pl-10 pr-10 text-sm text-[var(--app-text)] outline-none transition placeholder:text-[var(--text-subtle)] focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--app-text)]"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Filter size={13} />
              Filter
            </span>

            {FILTERS.map((filter) => {
              const active = activeFilter === filter.id

              return (
                <button
                  type="button"
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={[
                    'rounded-xl px-3 py-2.5 text-[11px] font-bold transition',
                    active
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-600/15'
                      : 'border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--app-text)]',
                  ].join(' ')}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Activity list */}
      {groupedActivities.length > 0 ? (
        <div className="space-y-6">
          {groupedActivities.map((group) => (
            <section key={group.label}>
              <div className="mb-4 flex items-center gap-3">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--app-text)]">
                  {group.label}
                </h2>
                <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[9px] font-bold text-[var(--text-muted)]">
                  {group.items.length}
                </span>
                <div className="h-px flex-1 bg-[var(--border)]" />
              </div>

              <div className="relative space-y-3">
                <div className="absolute bottom-5 left-5 top-5 w-px bg-[var(--border)]" />

                {group.items.map((item) => (
                  <ActivityRow
                    key={item.id}
                    item={item}
                    onOpen={(url) => navigate(url)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="flex min-h-[330px] flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
            {search || activeFilter !== 'all' ? (
              <Search size={27} />
            ) : (
              <Inbox size={27} />
            )}
          </span>

          <h2 className="mt-4 text-lg font-extrabold text-[var(--app-text)]">
            {search || activeFilter !== 'all'
              ? 'No matching activity'
              : 'Your history starts here'}
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
            {search || activeFilter !== 'all'
              ? 'Try another search or choose a different filter.'
              : 'When your workspace actions are recorded, they will appear here in chronological order.'}
          </p>

          {search || activeFilter !== 'all' ? (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setActiveFilter('all')
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-xs font-bold text-[var(--app-text)] transition hover:bg-[var(--surface-muted)]"
            >
              <X size={14} />
              Clear filters
            </button>
          ) : (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/tasks')}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-violet-500"
              >
                <CheckCircle2 size={14} />
                View tasks
              </button>
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-xs font-bold text-[var(--app-text)] transition hover:bg-[var(--surface-muted)]"
              >
                <FolderKanban size={14} />
                View projects
              </button>
            </div>
          )}
        </section>
      )}

      {/* Workspace snapshot */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-violet-500/15 bg-violet-500/[0.045] p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
            <Sparkles size={19} />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[var(--app-text)]">
              Workspace snapshot
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Current data, not activity event totals
            </p>
          </div>
        </div>

        <div className="flex gap-5 pl-[52px] sm:pl-0">
          <div>
            <p className="text-lg font-extrabold text-[var(--app-text)]">
              {totalTasks}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              Current tasks
            </p>
          </div>
          <div>
            <p className="text-lg font-extrabold text-[var(--app-text)]">
              {totalProjects}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              Current projects
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}