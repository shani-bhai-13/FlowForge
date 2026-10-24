import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import {
  useDraggable,
  useDroppable,
} from '@dnd-kit/core'
import {
  Search,
  Plus,
  LayoutGrid,
  ListFilter,
  CalendarDays,
  Flag,
  FolderKanban,
  MoreHorizontal,
  ArrowUpRight,
  CircleDashed,
  CircleDot,
  Clock3,
  CheckCircle2,
  GripVertical,
  X,
  Inbox,
} from 'lucide-react'

import { useWorkspaceStore } from '../store/workspaceStore'
import { TASK_STATUSES, TASK_PRIORITIES } from '../utils/workspace'

const columns = [
  {
    id: 'backlog',
    label: 'Backlog',
    description: 'Ideas for later',
    color: '#8B91A7',
    tint: 'rgba(139,145,167,.12)',
    Icon: CircleDashed,
  },
  {
    id: 'todo',
    label: 'To Do',
    description: 'Ready to start',
    color: '#6485F5',
    tint: 'rgba(100,133,245,.13)',
    Icon: CircleDot,
  },
  {
    id: 'in-progress',
    label: 'In Progress',
    description: 'Currently working',
    color: '#D99A38',
    tint: 'rgba(217,154,56,.14)',
    Icon: Clock3,
  },
  {
    id: 'done',
    label: 'Done',
    description: 'Completed tasks',
    color: '#2DAA85',
    tint: 'rgba(45,170,133,.13)',
    Icon: CheckCircle2,
  },
]

const priorityStyles = {
  low: {
    label: 'Low',
    color: '#75849A',
    background: 'rgba(117,132,154,.13)',
  },
  medium: {
    label: 'Medium',
    color: '#6485F5',
    background: 'rgba(100,133,245,.13)',
  },
  high: {
    label: 'High',
    color: '#D99A38',
    background: 'rgba(217,154,56,.14)',
  },
  urgent: {
    label: 'Urgent',
    color: '#E56C78',
    background: 'rgba(229,108,120,.14)',
  },
}

function formatDate(value) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function isOverdue(value, status) {
  if (!value || status === 'done') return false

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false

  date.setHours(23, 59, 59, 999)
  return date < new Date()
}

function TaskCard({ task, project, onOpen }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: task.id,
    data: { status: task.status },
  })

  const priority =
    priorityStyles[task.priority] || priorityStyles.medium

  const dueDate = formatDate(task.dueDate)
  const overdue = isOverdue(task.dueDate, task.status)

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined

  return (
    <article data-compactable="true"
      ref={setNodeRef}
      style={style}
      className={[
        'group relative rounded-2xl border p-4 transition-all duration-200',
        'border-[var(--border)] bg-[var(--surface)]',
        'hover:-translate-y-0.5 hover:border-violet-400/60',
        'hover:shadow-lg hover:shadow-violet-500/[0.06]',
        isDragging
          ? 'z-50 scale-[1.02] opacity-40 shadow-2xl'
          : '',
      ].join(' ')}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
          style={{
            color: priority.color,
            background: priority.background,
          }}
        >
          <Flag size={11} />
          {priority.label}
        </span>

        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${task.title}`}
          title="Drag to change status"
          className="cursor-grab rounded-lg p-1.5 text-[var(--text-subtle)] opacity-60 transition hover:bg-[var(--surface-muted)] hover:opacity-100 active:cursor-grabbing"
        >
          <GripVertical size={16} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className="block w-full text-left"
      >
        <h3 className="text-sm font-semibold leading-6 text-[var(--app-text)] transition group-hover:text-violet-500">
          {task.title || 'Untitled task'}
        </h3>

        {task.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[var(--text-muted)]">
            {task.description}
          </p>
        )}
      </button>

      {Array.isArray(task.labels) && task.labels.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {task.labels.slice(0, 3).map((label, index) => (
            <span
              key={`${label}-${index}`}
              className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)]"
            >
              {typeof label === 'string'
                ? label
                : label.name || 'Label'}
            </span>
          ))}
        </div>
      )}

      <div className="my-4 h-px bg-[var(--border)]" />

      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500">
            <FolderKanban size={14} />
          </span>

          <span className="truncate text-[11px] font-medium text-[var(--text-muted)]">
            {project?.name || 'Personal task'}
          </span>
        </div>

        {dueDate && (
          <span
            className={[
              'flex shrink-0 items-center gap-1 text-[10px] font-semibold',
              overdue ? 'text-rose-500' : 'text-[var(--text-muted)]',
            ].join(' ')}
          >
            <CalendarDays size={12} />
            {dueDate}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onOpen(task.id)}
        aria-label={`Open ${task.title}`}
        className="absolute bottom-[57px] right-3 rounded-lg p-1.5 text-[var(--text-subtle)] opacity-0 transition hover:bg-[var(--surface-muted)] group-hover:opacity-100"
      >
        <ArrowUpRight size={15} />
      </button>
    </article>
  )
}

function BoardColumn({
  column,
  tasks,
  projectsById,
  onOpenTask,
  onAddTask,
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `status:${column.id}`,
    data: { status: column.id },
  })

  const { Icon } = column

  return (
    <section className="flex min-w-0 flex-col">
      <div className="mb-3 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              color: column.color,
              background: column.tint,
            }}
          >
            <Icon size={17} />
          </span>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[var(--app-text)]">
              {column.label}
            </h2>
            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
              {column.description}
            </p>
          </div>
        </div>

        <span
          className="flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-bold"
          style={{
            color: column.color,
            background: column.tint,
          }}
        >
          {tasks.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={[
          'flex min-h-[300px] flex-1 flex-col gap-3 rounded-2xl p-1.5 transition-colors duration-200',
          isOver
            ? 'bg-violet-500/[0.08] ring-1 ring-inset ring-violet-400/50'
            : 'bg-[var(--surface-muted)]/50',
        ].join(' ')}
      >
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            project={projectsById[task.projectId]}
            onOpen={onOpenTask}
          />
        ))}

        {tasks.length === 0 && (
          <div
            className={[
              'flex min-h-[180px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center transition',
              isOver
                ? 'border-violet-400 bg-violet-500/[0.05]'
                : 'border-[var(--border)]',
            ].join(' ')}
          >
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--text-subtle)]">
              <Inbox size={19} />
            </span>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              {isOver ? 'Drop task here' : 'Nothing here yet'}
            </p>
            <p className="mt-1 text-[10px] text-[var(--text-subtle)]">
              {isOver
                ? 'Release to update status'
                : 'Drag a task into this column'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => onAddTask(column.id)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] px-3 py-3 text-xs font-semibold text-[var(--text-muted)] transition hover:border-violet-400/60 hover:bg-violet-500/[0.05] hover:text-violet-500"
        >
          <Plus size={15} />
          Add task
        </button>
      </div>
    </section>
  )
}

export default function BoardPage() {
  const navigate = useNavigate()

  const tasks = useWorkspaceStore((state) => state.tasks || [])
  const projects = useWorkspaceStore((state) => state.projects || [])
  const setTaskStatus = useWorkspaceStore(
    (state) => state.setTaskStatus,
  )

  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [dragMessage, setDragMessage] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor),
  )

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

      const matchesProject =
        projectFilter === 'all' ||
        task.projectId === projectFilter

      const matchesPriority =
        priorityFilter === 'all' ||
        task.priority === priorityFilter

      return matchesSearch && matchesProject && matchesPriority
    })
  }, [tasks, search, projectFilter, priorityFilter])

  const counts = useMemo(
    () =>
      columns.reduce((result, column) => {
        result[column.id] = filteredTasks.filter(
          (task) => task.status === column.id,
        ).length
        return result
      }, {}),
    [filteredTasks],
  )

  const completedCount = tasks.filter(
    (task) => task.status === 'done',
  ).length

  function handleDragEnd(event) {
    const { active, over } = event

    if (!over) return

    const draggedTask = tasks.find((task) => task.id === active.id)
    if (!draggedTask) return

    let targetStatus = over.data.current?.status

    if (!targetStatus && typeof over.id === 'string') {
      if (over.id.startsWith('status:')) {
        targetStatus = over.id.replace('status:', '')
      } else {
        const targetTask = tasks.find(
          (task) => task.id === over.id,
        )
        targetStatus = targetTask?.status
      }
    }

    if (
      !TASK_STATUSES.includes(targetStatus) ||
      draggedTask.status === targetStatus
    ) {
      return
    }

    setTaskStatus(draggedTask.id, targetStatus)

    const label =
      columns.find((column) => column.id === targetStatus)?.label ||
      targetStatus

    setDragMessage(`Task moved to ${label}`)
    window.setTimeout(() => setDragMessage(''), 2200)
  }

  function openNewTask(status = 'todo') {
    navigate('/tasks', {
      state: { openCreate: true, defaultStatus: status },
    })
  }

  const hasFilters =
    search.trim() ||
    projectFilter !== 'all' ||
    priorityFilter !== 'all'

  return (
    <div className="min-h-full space-y-6 pb-8">
      {/* Page heading */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-20 h-52 w-52 rounded-full bg-violet-500/[0.10] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-1/4 h-40 w-40 rounded-full bg-blue-500/[0.08] blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                <LayoutGrid size={17} />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-500">
                Workspace / Board
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--app-text)] sm:text-3xl">
              Kanban Board
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              Move work forward. Organize tasks, track progress, and keep
              every project on course.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openNewTask()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-600/25 active:translate-y-0"
          >
            <Plus size={17} />
            Create task
          </button>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-4">
          {[
            {
              label: 'Total tasks',
              value: tasks.length,
              color: '#8B91A7',
              icon: LayoutGrid,
            },
            {
              label: 'To do',
              value: counts.todo || 0,
              color: '#6485F5',
              icon: CircleDot,
            },
            {
              label: 'In progress',
              value: counts['in-progress'] || 0,
              color: '#D99A38',
              icon: Clock3,
            },
            {
              label: 'Completed',
              value: completedCount,
              color: '#2DAA85',
              icon: CheckCircle2,
            },
          ].map((item) => {
            const Icon = item.icon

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
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks or descriptions..."
            aria-label="Search board tasks"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] pl-10 pr-10 text-sm text-[var(--app-text)] outline-none transition placeholder:text-[var(--text-subtle)] focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--app-text)]"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex h-11 min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 sm:min-w-[170px]">
            <FolderKanban
              size={15}
              className="shrink-0 text-[var(--text-muted)]"
            />
            <select
              value={projectFilter}
              onChange={(event) => setProjectFilter(event.target.value)}
              aria-label="Filter by project"
              className="w-full min-w-0 appearance-none bg-transparent pr-1 text-xs font-medium text-[var(--app-text)] outline-none"
            >
              <option value="all">All projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>

          <label className="relative flex h-11 min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 sm:min-w-[145px]">
            <ListFilter
              size={15}
              className="shrink-0 text-[var(--text-muted)]"
            />
            <select
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
              aria-label="Filter by priority"
              className="w-full min-w-0 appearance-none bg-transparent pr-1 text-xs font-medium text-[var(--app-text)] outline-none"
            >
              <option value="all">All priorities</option>
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() +
                    priority.slice(1)}
                </option>
              ))}
            </select>
          </label>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setProjectFilter('all')
                setPriorityFilter('all')
              }}
              className="h-11 rounded-xl px-3 text-xs font-semibold text-violet-500 transition hover:bg-violet-500/10"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Board */}
      {tasks.length === 0 ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 text-center">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
            <LayoutGrid size={28} />
          </span>
          <h2 className="text-lg font-bold text-[var(--app-text)]">
            Your board starts here
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
            Create your first task and organize it into a workflow.
            Your board will update automatically.
          </p>
          <button
            type="button"
            onClick={() => openNewTask()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
          >
            <Plus size={16} />
            Create first task
          </button>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="flex min-h-[250px] flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 text-center">
          <Search size={25} className="mb-3 text-[var(--text-subtle)]" />
          <h2 className="font-bold text-[var(--app-text)]">
            No matching tasks
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Try another search or clear your filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setProjectFilter('all')
              setPriorityFilter('all')
            }}
            className="mt-4 text-sm font-semibold text-violet-500 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
            {columns.map((column) => (
              <BoardColumn
                key={column.id}
                column={column}
                tasks={filteredTasks.filter(
                  (task) => task.status === column.id,
                )}
                projectsById={projectsById}
                onOpenTask={(taskId) => navigate(`/tasks/${taskId}`)}
                onAddTask={openNewTask}
              />
            ))}
          </div>
        </DndContext>
      )}

      {dragMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-emerald-500/20 bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--app-text)] shadow-xl"
        >
          <CheckCircle2 size={17} className="text-emerald-500" />
          {dragMessage}
        </div>
      )}
    </div>
  )
}