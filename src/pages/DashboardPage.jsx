
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  Clock3,
  FolderKanban,
  Plus,
  Sparkles,
  TrendingUp,
  Target,
} from 'lucide-react'

import Button from '../components/ui/Button'
import TaskFormModal from '../features/tasks/components/TaskFormModal'
import { useWorkspaceStore } from '../store/workspaceStore'
import { isTaskOverdue } from '../utils/workspace'

const projectColors = [
  'bg-[#e9e5f4] text-[#78659c]',
  'bg-[#dfeae4] text-[#547c68]',
  'bg-[#f3e6d8] text-[#a57649]',
  'bg-[#e4eadb] text-[#60754e]',
]

const statusStyles = {
  backlog: 'bg-slate-100 text-slate-600',
  todo: 'bg-[#f2f0e9] text-[#6f705f]',
  'in-progress': 'bg-blue-50 text-blue-700',
  done: 'bg-green-50 text-green-700',
}

function formatDate(date) {
  if (!date) return 'No due date'

  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return 'No due date'

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

function formatRelativeTime(value) {
  if (!value) return 'Recently'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Recently'

  const minutes = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 60000),
  )

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

function SectionHeading({ title, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold tracking-tight text-[#292a26]">
        {title}
      </h2>
      {action}
    </div>
  )
}

function StatCard({ item }) {
  const Icon = item.icon

  return (
    <article className="rounded-2xl border border-[#eaeae4] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-[#85867d]">
          {item.label}
        </p>

        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.color}`}
        >
          <Icon size={18} strokeWidth={1.8} />
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <p className="text-3xl font-semibold tracking-[-0.06em] text-[#292a26]">
          {item.value}
        </p>

        <span className="pb-1 text-[10px] text-[#96978e]">
          {item.note}
        </span>
      </div>
    </article>
  )
}

export default function DashboardPage() {
  const tasks = useWorkspaceStore((state) => state.tasks)
  const projects = useWorkspaceStore((state) => state.projects)
  const activities = useWorkspaceStore((state) => state.activities)

  const [taskModalOpen, setTaskModalOpen] = useState(false)

  const stats = useMemo(() => [
    {
      label: 'Total tasks',
      value: tasks.length,
      note: 'Across all projects',
      icon: CircleDashed,
      color: 'bg-[#edf1e7] text-[#667b55]',
    },
    {
      label: 'In progress',
      value: tasks.filter((task) => task.status === 'in-progress').length,
      note: 'Currently underway',
      icon: Clock3,
      color: 'bg-[#f8eee0] text-[#a67c40]',
    },
    {
      label: 'Completed',
      value: tasks.filter((task) => task.status === 'done').length,
      note: 'Tasks completed',
      icon: CheckCircle2,
      color: 'bg-[#e8f2eb] text-[#568268]',
    },
    {
      label: 'Overdue',
      value: tasks.filter((task) => isTaskOverdue(task)).length,
      note: 'Need your attention',
      icon: CircleAlert,
      color: 'bg-[#f7e9e6] text-[#b76c5d]',
    },
  ], [tasks])

  const projectCards = useMemo(() => {
    return projects.slice(0, 4).map((project, index) => {
      const projectTasks = tasks.filter(
        (task) => task.projectId === project.id,
      )

      const completed = projectTasks.filter(
        (task) => task.status === 'done',
      ).length

      const progress = projectTasks.length
        ? Math.round((completed / projectTasks.length) * 100)
        : 0

      return {
        ...project,
        index,
        totalTasks: projectTasks.length,
        completed,
        progress,
      }
    })
  }, [projects, tasks])

  const recentTasks = useMemo(() => {
    return [...tasks]
      .sort((a, b) => {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      })
      .slice(0, 5)
  }, [tasks])

  const recentActivities = useMemo(() => {
    return [...activities]
      .sort((a, b) => {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      })
      .slice(0, 4)
  }, [activities])

  const weeklyProductivity = useMemo(() => {
    const today = new Date()
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setHours(0, 0, 0, 0)
      date.setDate(today.getDate() - (6 - index))
      return {
        key: date.toISOString().slice(0, 10),
        label: date.toLocaleDateString('en-US', { weekday: 'short' }),
        count: 0,
        isToday: index === 6,
      }
    })
    const byDate = new Map(days.map((day) => [day.key, day]))
    tasks.filter((task) => task.status === 'done').forEach((task) => {
      const value = task.updatedAt || task.createdAt
      if (!value) return
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const bucket = byDate.get(key)
      if (bucket) bucket.count += 1
    })
    return days
  }, [tasks])

  const completedThisWeek = weeklyProductivity.reduce((total, day) => total + day.count, 0)
  const chartMax = Math.max(3, ...weeklyProductivity.map((day) => day.count))

  function getProjectName(projectId) {
    return projects.find((project) => project.id === projectId)?.name
      || 'No project'
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-8">
      {/* Welcome */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#71815f]">
            <Sparkles size={14} />
            YOUR WORKSPACE AT A GLANCE
          </div>

          <h1 className="text-2xl font-semibold tracking-[-0.05em] text-[#292a26] sm:text-[30px]">
            Good day, Zeeshan.
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#85867d]">
            Here’s what’s happening with your projects. Let’s make today count.
          </p>
        </div>

        <Button
          onClick={() => setTaskModalOpen(true)}
          className="self-start sm:self-auto"
        >
          <Plus size={16} />
          Create new task
        </Button>
      </section>

      {/* Live statistics */}
      <section className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard key={item.label} item={item} />
        ))}
      </section>

      {/* Weekly productivity */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,.8fr)]">
        <article className="productivity-card rounded-2xl border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.13em] text-[var(--accent)]"><TrendingUp size={14} /> Weekly momentum</div>
              <h2 className="text-base font-bold text-[#292a26]">Your productivity pulse</h2>
              <p className="mt-1 text-xs text-[#85867d]">Tasks completed over the last seven days</p>
            </div>
            <span className="chart-period-pill">Last 7 days</span>
          </div>
          <div className="weekly-chart mt-5" role="img" aria-label={`Weekly completed tasks: ${weeklyProductivity.map((day) => `${day.label} ${day.count}`).join(', ')}`}>
            {weeklyProductivity.map((day) => (
              <div className="chart-day" key={day.key}>
                <div className="chart-bar-track"><div className={`chart-bar ${day.isToday ? 'is-today' : ''}`} style={{ height: `${Math.max(8, (day.count / chartMax) * 100)}%` }}><span>{day.count || ''}</span></div></div>
                <span className={`chart-day-label ${day.isToday ? 'is-today' : ''}`}>{day.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-4">
            <span className="text-[11px] text-[var(--text-muted)]">Small steps add up. Keep the momentum going.</span>
            <Link to="/tasks" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-strong)] hover:gap-2">View tasks <ArrowRight size={13} /></Link>
          </div>
        </article>
        <article className="focus-card rounded-2xl border p-5 sm:p-6">
          <div className="focus-orb"><Target size={21} /></div>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[.14em] text-white/65">Weekly achievement</p>
          <div className="mt-2 flex items-end gap-2"><span className="text-4xl font-bold tracking-[-.06em] text-white">{completedThisWeek}</span><span className="mb-1 text-xs text-white/65">tasks completed</span></div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-indigo-200 transition-all duration-700" style={{ width: `${Math.min(100, completedThisWeek * 12.5)}%` }} /></div>
          <p className="mt-3 text-xs leading-5 text-white/70">{completedThisWeek ? 'Nice work — your progress is building day by day.' : 'Your next completed task can start a fresh streak.'}</p>
          <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-white"><span className="focus-status-dot" />Workspace is in motion</div>
        </article>
      </section>

      {/* Projects and activity */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,1fr)]">
        <div className="min-w-0">
          <SectionHeading
            title="Your projects"
            action={
              <Link
                to="/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#657953] hover:text-[#3e5032]"
              >
                View all <ArrowRight size={14} />
              </Link>
            }
          />

          {projectCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dcded3] bg-white p-8 text-center">
              <FolderKanban
                size={25}
                className="mx-auto text-[#85867d]"
              />
              <h3 className="mt-3 text-sm font-semibold text-[#303129]">
                No projects yet
              </h3>
              <p className="mt-1 text-xs text-[#85867d]">
                Your projects will appear here when available.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {projectCards.map((project) => (
                <article
                  key={project.id}
                  className="rounded-2xl border border-[#eaeae4] bg-white p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${projectColors[project.index % projectColors.length]}`}
                    >
                      {project.name
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join('')
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-[#303129]">
                        {project.name}
                      </h3>

                      <p className="mt-1 truncate text-xs text-[#909188]">
                        {project.description || 'Project workspace'}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-lg bg-[#f5f5f1] px-2 py-1 text-[10px] font-semibold text-[#77786e]">
                      {project.progress}%
                    </span>
                  </div>

                  <div
                    className="mt-5 h-1.5 overflow-hidden rounded-full bg-[#efefe9]"
                    role="progressbar"
                    aria-label={`${project.name} progress`}
                    aria-valuenow={project.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-[#82936d] transition-all duration-300"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#909188]">
                    <span>
                      {project.completed} / {project.totalTasks} tasks completed
                    </span>

                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={12} />
                      {project.dueDate
                        ? `Due ${formatDate(project.dueDate)}`
                        : 'No due date'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <SectionHeading
            title="Recent activity"
            action={
              <Link
                to="/activity"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#657953] hover:text-[#3e5032]"
              >
                View all <ArrowRight size={14} />
              </Link>
            }
          />

          <div className="rounded-2xl border border-[#eaeae4] bg-white p-4 sm:p-5">
            {recentActivities.length === 0 ? (
              <div className="py-8 text-center">
                <Clock3
                  size={24}
                  className="mx-auto text-[#85867d]"
                />
                <p className="mt-3 text-sm font-medium text-[#303129]">
                  No recent activity
                </p>
                <p className="mt-1 text-xs text-[#85867d]">
                  Your workspace activity will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {recentActivities.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e4eadb] text-[#60754e]">
                      <Sparkles size={15} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium leading-5 text-[#303129]">
                        {item.message || 'Workspace updated'}
                      </p>

                      {item.projectId && (
                        <p className="mt-0.5 truncate text-xs text-[#85867d]">
                          {getProjectName(item.projectId)}
                        </p>
                      )}

                      <p className="mt-2 text-[10px] text-[#a0a197]">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>

                    {index === 0 && (
                      <ArrowUpRight
                        size={15}
                        className="shrink-0 text-[#92938a]"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 rounded-xl bg-[#f7f7f3] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#303129]">
                <FolderKanban size={15} className="text-[#788a65]" />
                Keep your projects moving
              </div>

              <p className="mt-2 text-xs leading-5 text-[#85867d]">
                Break big goals into smaller tasks and track your progress in one place.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent tasks */}
      <section>
        <SectionHeading
          title="Recent tasks"
          action={
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#657953] hover:text-[#3e5032]"
            >
              View all <ArrowRight size={14} />
            </Link>
          }
        />

        <div className="overflow-hidden rounded-2xl border border-[#eaeae4] bg-white">
          {recentTasks.length === 0 ? (
            <div className="p-8 text-center">
              <CircleDashed
                size={25}
                className="mx-auto text-[#85867d]"
              />
              <h3 className="mt-3 text-sm font-semibold text-[#303129]">
                Your task list is empty
              </h3>
              <p className="mt-1 text-xs text-[#85867d]">
                Create your first task to get started.
              </p>
              <Button
                className="mt-4"
                onClick={() => setTaskModalOpen(true)}
              >
                <Plus size={15} />
                Create task
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[#efefe9]">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#fdfdfa] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 text-[#85867d]">
                      {task.status === 'done' ? (
                        <CheckCircle2 size={17} className="text-green-600" />
                      ) : (
                        <CircleDashed size={17} />
                      )}
                    </span>

                    <div className="min-w-0">
                      <Link
                        to={`/tasks/${task.id}`}
                        className={`text-sm font-semibold text-[#303129] hover:text-[#657953] ${
                          task.status === 'done' ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {task.title}
                      </Link>

                      <p className="mt-1 truncate text-xs text-[#85867d]">
                        {getProjectName(task.projectId)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-7 sm:pl-0">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                        statusStyles[task.status] || statusStyles.todo
                      }`}
                    >
                      {task.status === 'in-progress'
                        ? 'In progress'
                        : task.status === 'done'
                          ? 'Completed'
                          : task.status === 'backlog'
                            ? 'Backlog'
                            : 'To do'}
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs text-[#85867d]">
                      <CalendarDays size={13} />
                      {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
      />
    </div>
  )
}
