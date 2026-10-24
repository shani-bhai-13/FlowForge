import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  Plus,
  Search,
  X,
  CalendarCheck,
  ListTodo,
  AlertCircle,
} from 'lucide-react'

import { useWorkspaceStore } from '../store/workspaceStore'

const STATUS_CONFIG = {
  backlog: {
    label: 'Backlog',
    color: '#9298AA',
    bg: 'rgba(146,152,170,.14)',
  },
  todo: {
    label: 'To Do',
    color: '#6685F5',
    bg: 'rgba(102,133,245,.14)',
  },
  'in-progress': {
    label: 'In Progress',
    color: '#D99A38',
    bg: 'rgba(217,154,56,.15)',
  },
  done: {
    label: 'Done',
    color: '#2DAA85',
    bg: 'rgba(45,170,133,.14)',
  },
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function parseDate(value) {
  if (!value) return null

  // Date-only values should be interpreted as local calendar dates.
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return Number.isNaN(date.getTime()) ? null : date
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfDay(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  )
}

function isSameDay(a, b) {
  return Boolean(a && b && dateKey(a) === dateKey(b))
}

function isSameMonth(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth()
  )
}

function formatMonth(date) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function isTaskOverdue(task, today) {
  const due = parseDate(task.dueDate)
  if (!due || task.status === 'done') return false

  return startOfDay(due).getTime() < startOfDay(today).getTime()
}

function buildCalendarDays(monthDate) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()

  const firstDay = new Date(year, month, 1)
  const mondayOffset = (firstDay.getDay() + 6) % 7

  const start = new Date(year, month, 1 - mondayOffset)

  // Six complete weeks keep the calendar layout stable.
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
}

function getStatus(task) {
  return STATUS_CONFIG[task.status] || STATUS_CONFIG.todo
}

function CalendarTask({ task, onOpen, today }) {
  const status = getStatus(task)
  const overdue = isTaskOverdue(task, today)

  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      title={`${task.title || 'Untitled task'} · ${status.label}`}
      className="group flex w-full min-w-0 items-start gap-1.5 rounded-md px-1.5 py-1 text-left transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
      style={{ background: status.bg }}
    >
      <span
        className="mt-[4px] h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ background: overdue ? '#E56C78' : status.color }}
      />

      <span
        className={[
          'min-w-0 flex-1 truncate text-[10px] font-semibold leading-4 sm:text-[11px]',
          overdue
            ? 'text-rose-500'
            : 'text-[var(--app-text)]',
        ].join(' ')}
      >
        {task.title || 'Untitled task'}
      </span>

      {task.status === 'done' && (
        <CheckCircle2
          size={11}
          className="mt-0.5 shrink-0"
          style={{ color: status.color }}
        />
      )}
    </button>
  )
}

export default function CalendarPage() {
  const navigate = useNavigate()

  const tasks = useWorkspaceStore((state) => state.tasks || [])
  const projects = useWorkspaceStore((state) => state.projects || [])

  const [monthDate, setMonthDate] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showWeekends, setShowWeekends] = useState(true)

  const today = useMemo(() => new Date(), [])
  const todayKey = dateKey(today)

  const projectsById = useMemo(
    () =>
      Object.fromEntries(
        projects.map((project) => [project.id, project]),
      ),
    [projects],
  )

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase()

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        [task.title, task.description]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))

      const matchesStatus =
        statusFilter === 'all' || task.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [tasks, search, statusFilter])

  const tasksByDate = useMemo(() => {
    const grouped = {}

    filteredTasks.forEach((task) => {
      const dueDate = parseDate(task.dueDate)
      if (!dueDate) return

      const key = dateKey(dueDate)
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(task)
    })

    Object.values(grouped).forEach((dayTasks) => {
      dayTasks.sort((a, b) => {
        const priorityOrder = {
          urgent: 0,
          high: 1,
          medium: 2,
          low: 3,
        }

        return (
          (priorityOrder[a.priority] ?? 2) -
          (priorityOrder[b.priority] ?? 2)
        )
      })
    })

    return grouped
  }, [filteredTasks])

  const calendarDays = useMemo(
    () => buildCalendarDays(monthDate),
    [monthDate],
  )

  const visibleDays = useMemo(
    () =>
      showWeekends
        ? calendarDays
        : calendarDays.filter((date) => {
            const day = date.getDay()
            return day !== 0 && day !== 6
          }),
    [calendarDays, showWeekends],
  )

  const selectedKey = dateKey(selectedDate)
  const selectedTasks = tasksByDate[selectedKey] || []

  const monthTasks = useMemo(
    () =>
      filteredTasks.filter((task) => {
        const dueDate = parseDate(task.dueDate)
        return dueDate && isSameMonth(dueDate, monthDate)
      }),
    [filteredTasks, monthDate],
  )

  const monthCompleted = monthTasks.filter(
    (task) => task.status === 'done',
  ).length

  const monthOverdue = monthTasks.filter((task) =>
    isTaskOverdue(task, today),
  ).length

  const withoutDueDate = filteredTasks.filter(
    (task) => !parseDate(task.dueDate),
  ).length

  function changeMonth(offset) {
    setMonthDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + offset,
          1,
        ),
    )
  }

  function goToToday() {
    const now = new Date()
    setMonthDate(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelectedDate(now)
  }

  function openNewTask() {
    navigate('/tasks', {
      state: {
        openCreate: true,
        defaultDueDate: dateKey(selectedDate),
      },
    })
  }

  const gridClass = showWeekends
    ? 'grid-cols-7'
    : 'grid-cols-5'

  return (
    <div className="min-h-full space-y-6 pb-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-indigo-500/[0.10] blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-32 rounded-full bg-violet-500/[0.08] blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                <CalendarDays size={17} />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-500">
                Workspace / Schedule
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--app-text)] sm:text-3xl">
              Calendar
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              Plan your deadlines, see your workload, and stay one
              step ahead.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewTask}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            <Plus size={17} />
            New task
          </button>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-4">
          {[
            {
              label: 'Tasks this month',
              value: monthTasks.length,
              color: '#6685F5',
              Icon: ListTodo,
            },
            {
              label: 'Completed',
              value: monthCompleted,
              color: '#2DAA85',
              Icon: CheckCircle2,
            },
            {
              label: 'Overdue',
              value: monthOverdue,
              color: '#E56C78',
              Icon: AlertCircle,
            },
            {
              label: 'No deadline',
              value: withoutDueDate,
              color: '#9298AA',
              Icon: Circle,
            },
          ].map((item) => {
            const Icon = item.Icon

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    {item.label}
                  </span>
                  <Icon size={15} style={{ color: item.color }} />
                </div>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--app-text)]">
                  {item.value}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Calendar toolbar */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-muted)] transition hover:border-indigo-400/50 hover:bg-indigo-500/10 hover:text-indigo-500"
            >
              <ArrowLeft size={16} />
            </button>

            <button
              type="button"
              onClick={goToToday}
              className="h-10 rounded-xl border border-[var(--border)] px-4 text-xs font-bold text-[var(--app-text)] transition hover:bg-[var(--surface-muted)]"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-muted)] transition hover:border-indigo-400/50 hover:bg-indigo-500/10 hover:text-indigo-500"
            >
              <ArrowRight size={16} />
            </button>

            <h2 className="ml-1 text-lg font-extrabold tracking-tight text-[var(--app-text)] sm:ml-3 sm:text-xl">
              {formatMonth(monthDate)}
            </h2>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1 sm:min-w-[210px]">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find a task..."
                aria-label="Search calendar tasks"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] pl-9 pr-9 text-xs text-[var(--app-text)] outline-none transition placeholder:text-[var(--text-subtle)] focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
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

            <label className="flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] px-3">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Status
              </span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter calendar by status"
                className="min-w-0 bg-transparent text-xs font-semibold text-[var(--app-text)] outline-none"
              >
                <option value="all">All</option>
                {Object.entries(STATUS_CONFIG).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="text-[var(--text-subtle)]"
              />
            </label>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {Object.entries(STATUS_CONFIG).map(([key, status]) => (
              <span
                key={key}
                className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-muted)]"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: status.color }}
                />
                {status.label}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowWeekends((value) => !value)}
            className="rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-indigo-500 transition hover:bg-indigo-500/10"
          >
            {showWeekends ? 'Hide weekends' : 'Show weekends'}
          </button>
        </div>
      </section>

      {/* Month grid */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className={`grid ${gridClass} border-b border-[var(--border)] bg-[var(--surface-muted)]`}>
          {WEEKDAYS.filter(
            (day) =>
              showWeekends || (day !== 'Sat' && day !== 'Sun'),
          ).map((day) => (
            <div
              key={day}
              className="py-3 text-center text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] sm:text-[10px]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className={`grid ${gridClass}`}>
          {visibleDays.map((date) => {
            const key = dateKey(date)
            const dayTasks = tasksByDate[key] || []
            const isToday = key === todayKey
            const isSelected = key === selectedKey
            const currentMonth = isSameMonth(date, monthDate)
            const visibleTasks = dayTasks.slice(0, 3)
            const remaining = dayTasks.length - visibleTasks.length

            return (
              <div
                key={key}
                className={[
                  'group min-w-0 border-b border-r border-[var(--border)] p-1 transition-colors sm:p-2',
                  'min-h-[105px] sm:min-h-[135px] lg:min-h-[150px]',
                  !currentMonth ? 'bg-[var(--surface-muted)]/60' : '',
                  isSelected
                    ? 'bg-indigo-500/[0.055] ring-1 ring-inset ring-indigo-400/50'
                    : 'hover:bg-[var(--surface-muted)]/50',
                ].join(' ')}
              >
                <div className="mb-1.5 flex items-center justify-between gap-1 sm:mb-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    aria-label={`Select ${formatLongDate(date)}`}
                    className={[
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold transition sm:h-8 sm:w-8 sm:text-xs',
                      isToday
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                        : isSelected
                          ? 'bg-indigo-500/15 text-indigo-500'
                          : currentMonth
                            ? 'text-[var(--app-text)] hover:bg-[var(--surface-muted)]'
                            : 'text-[var(--text-subtle)]',
                    ].join(' ')}
                  >
                    {date.getDate()}
                  </button>

                  {dayTasks.length > 0 && (
                    <span className="rounded-md bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--text-muted)]">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {visibleTasks.map((task) => (
                    <CalendarTask
                      key={task.id}
                      task={task}
                      onOpen={(id) => navigate(`/tasks/${id}`)}
                      today={today}
                    />
                  ))}

                  {remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(date)}
                      className="w-full rounded-md px-1.5 py-1 text-left text-[9px] font-bold text-indigo-500 transition hover:bg-indigo-500/10 sm:text-[10px]"
                    >
                      +{remaining} more
                    </button>
                  )}
                </div>

                {dayTasks.length === 0 && currentMonth && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(date)
                    }}
                    className="mt-1 hidden w-full items-center justify-center rounded-md py-1 text-[9px] text-[var(--text-subtle)] opacity-0 transition hover:bg-indigo-500/10 hover:text-indigo-500 group-hover:opacity-100 sm:flex"
                    aria-label={`Select ${formatLongDate(date)}`}
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Selected day details */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
              <CalendarCheck size={20} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-indigo-500">
                Selected day
              </p>
              <h2 className="mt-1 text-base font-extrabold text-[var(--app-text)]">
                {formatLongDate(selectedDate)}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewTask}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3.5 py-2.5 text-xs font-bold text-[var(--app-text)] transition hover:border-indigo-400/50 hover:bg-indigo-500/10 hover:text-indigo-500"
          >
            <Plus size={15} />
            Add task
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {selectedTasks.length > 0 ? (
            <div className="space-y-2">
              {selectedTasks.map((task) => {
                const status = getStatus(task)
                const project = projectsById[task.projectId]
                const overdue = isTaskOverdue(task, today)

                return (
                  <button
                    type="button"
                    key={task.id}
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-[var(--border)] p-3 text-left transition hover:border-indigo-400/50 hover:bg-[var(--surface-muted)] sm:p-4"
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        color: status.color,
                        background: status.bg,
                      }}
                    >
                      {task.status === 'done' ? (
                        <CheckCircle2 size={17} />
                      ) : (
                        <Clock3 size={17} />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[var(--app-text)]">
                        {task.title || 'Untitled task'}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[var(--text-muted)]">
                        <span>{project?.name || 'Personal task'}</span>
                        <span>·</span>
                        <span>{status.label}</span>
                        {task.priority && (
                          <>
                            <span>·</span>
                            <span className="capitalize">
                              {task.priority} priority
                            </span>
                          </>
                        )}
                      </span>
                    </span>

                    {overdue && (
                      <span className="shrink-0 rounded-lg bg-rose-500/10 px-2 py-1 text-[9px] font-bold text-rose-500">
                        Overdue
                      </span>
                    )}

                    <ArrowRight
                      size={15}
                      className="shrink-0 text-[var(--text-subtle)] transition group-hover:translate-x-0.5 group-hover:text-indigo-500"
                    />
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--text-subtle)]">
                <CalendarDays size={22} />
              </span>
              <h3 className="mt-3 text-sm font-bold text-[var(--app-text)]">
                No tasks scheduled
              </h3>
              <p className="mt-1 max-w-xs text-xs leading-5 text-[var(--text-muted)]">
                There are no tasks with a deadline on this date.
                Add one to plan your work.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}