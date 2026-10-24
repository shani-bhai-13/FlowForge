
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { toast } from '../utils/toast'
import {
    Plus, Search, SlidersHorizontal, CalendarDays, Copy, Download,
    Pencil, Trash2, ArrowUpDown, ListTodo, CircleAlert, CheckSquare, X,
    CalendarClock, Zap, LayoutGrid,
} from 'lucide-react'
import Button from '../components/ui/Button'
import TaskFormModal from '../features/tasks/components/TaskFormModal'
import { useWorkspaceStore } from '../store/workspaceStore'
import {
    TASK_STATUSES, TASK_PRIORITIES, STATUS_LABELS, PRIORITY_LABELS,
    isTaskOverdue,
} from '../utils/workspace'
import { serializeTasksToCsv } from '../utils/csv'
import { matchesQuickView, matchesTaskSearch } from '../utils/taskViews'

const priorityStyles = {
    low: 'bg-slate-100 text-slate-600',
    medium: 'bg-blue-50 text-blue-700',
    high: 'bg-orange-50 text-orange-700',
    urgent: 'bg-red-50 text-red-700',
}

const statusStyles = {
    backlog: 'bg-slate-100 text-slate-600',
    todo: 'bg-[#f2f0e9] text-[#6f705f]',
    'in-progress': 'bg-blue-50 text-blue-700',
    done: 'bg-green-50 text-green-700',
}

function formatDate(date) {
    if (!date) return 'No due date'
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    })
}

export default function TasksPage() {
    const location = useLocation()
    const navigate = useNavigate()
    const [modalDefaults, setModalDefaults] = useState({ status: 'todo', dueDate: '' })
    const tasks = useWorkspaceStore((state) => state.tasks)
    const projects = useWorkspaceStore((state) => state.projects)
    const showCompletedTasks = useWorkspaceStore(
        (state) => state.preferences?.showCompletedTasks !== false,
    )
    const setTaskStatus = useWorkspaceStore((state) => state.setTaskStatus)
    const updateTask = useWorkspaceStore((state) => state.updateTask)
    const duplicateTask = useWorkspaceStore((state) => state.duplicateTask)
    const deleteTask = useWorkspaceStore((state) => state.deleteTask)
    const restoreDeletedTask = useWorkspaceStore((state) => state.restoreDeletedTask)
    const restoreDeletedTasks = useWorkspaceStore((state) => state.restoreDeletedTasks)

    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [priorityFilter, setPriorityFilter] = useState('all')
    const [projectFilter, setProjectFilter] = useState('all')
    const [sortBy, setSortBy] = useState('dueDate')
    const [modalOpen, setModalOpen] = useState(false)
    const [editingTask, setEditingTask] = useState(null)
    const [selectedIds, setSelectedIds] = useState([])
    const [smartFilter, setSmartFilter] = useState('all')
    const [density, setDensity] = useState('comfortable')

    useEffect(() => {
        const routeState = location.state
        if (!routeState?.openCreate) return

        setEditingTask(null)
        setModalDefaults({
            status: TASK_STATUSES.includes(routeState.defaultStatus)
                ? routeState.defaultStatus
                : 'todo',
            dueDate: typeof routeState.defaultDueDate === 'string'
                ? routeState.defaultDueDate
                : '',
        })
        setModalOpen(true)
        navigate(location.pathname, { replace: true, state: null })
    }, [location.key, location.pathname, location.state, navigate])

    const filteredTasks = useMemo(() => {
        const projectNames = new Map(projects.map((project) => [project.id, project.name]))

        return [...tasks]
            .filter((task) => {
                const matchesSearch = matchesTaskSearch(task, search, projectNames.get(task.projectId) ?? '')

                const matchesSmartFilter = matchesQuickView(task, smartFilter)

                return (
                    matchesSearch && matchesSmartFilter &&
                    (showCompletedTasks || statusFilter !== 'all' || smartFilter === 'completed' || task.status !== 'done') &&
                    (statusFilter === 'all' || task.status === statusFilter) &&
                    (priorityFilter === 'all' || task.priority === priorityFilter) &&
                    (
                        projectFilter === 'all' ||
                        (projectFilter === 'unassigned'
                            ? !task.projectId
                            : task.projectId === projectFilter)
                    )
                )
            })
            .sort((a, b) => {
                if (sortBy === 'title') return a.title.localeCompare(b.title)
                if (sortBy === 'priority') {
                    return TASK_PRIORITIES.indexOf(b.priority) - TASK_PRIORITIES.indexOf(a.priority)
                }
                if (sortBy === 'createdAt') return new Date(b.createdAt) - new Date(a.createdAt)
                return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31')
            })
    }, [tasks, projects, search, statusFilter, priorityFilter, projectFilter, sortBy, showCompletedTasks, smartFilter])

    function toggleTaskSelection(taskId) {
        setSelectedIds((current) => current.includes(taskId)
            ? current.filter((id) => id !== taskId)
            : [...current, taskId])
    }

    function toggleVisibleSelection() {
        const visibleIds = filteredTasks.map((task) => task.id)
        const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))
        setSelectedIds((current) => allVisibleSelected
            ? current.filter((id) => !visibleIds.includes(id))
            : [...new Set([...current, ...visibleIds])])
    }

    function updateSelectedStatus(status) {
        const validIds = selectedIds.filter((id) => tasks.some((task) => task.id === id))
        if (!validIds.length) return
        try {
            validIds.forEach((id) => setTaskStatus(id, status))
            toast.success(`Updated ${validIds.length} task${validIds.length === 1 ? '' : 's'}.`)
            setSelectedIds([])
        } catch (error) {
            toast.error(error.message || 'Could not update selected tasks.')
        }
    }

    function updateSelectedPriority(priority) {
        const validIds = selectedIds.filter((id) => tasks.some((task) => task.id === id))
        if (!validIds.length || !TASK_PRIORITIES.includes(priority)) return
        try {
            validIds.forEach((id) => updateTask(id, { priority }))
            toast.success(`Updated priority for ${validIds.length} task${validIds.length === 1 ? '' : 's'}.`)
            setSelectedIds([])
        } catch (error) {
            toast.error(error.message || 'Could not update selected priorities.')
        }
    }

    function deleteSelectedTasks() {
        const validIds = selectedIds.filter((id) => tasks.some((task) => task.id === id))
        if (!validIds.length) return
        if (!window.confirm(`Delete ${validIds.length} selected task${validIds.length === 1 ? '' : 's'}? This cannot be undone.`)) return
        const snapshots = validIds.map((id) => tasks.find((task) => task.id === id)).filter(Boolean)
        let deletedCount = 0
        validIds.forEach((id) => { if (deleteTask(id)) deletedCount += 1 })
        setSelectedIds([])
        if (deletedCount === 1 && snapshots[0]) {
            toast.action('Task deleted.', 'Undo', () => {
                try { restoreDeletedTask(snapshots[0]); toast.success('Task restored successfully.') }
                catch (error) { toast.error(error.message || 'Could not restore task.') }
            })
        } else if (deletedCount > 1) {
            toast.action(`${deletedCount} tasks deleted.`, 'Undo all', () => {
                try {
                    restoreDeletedTasks(snapshots)
                    toast.success(`${snapshots.length} tasks restored successfully.`)
                } catch (error) { toast.error(error.message || 'Could not restore all tasks.') }
            })
        }
    }

    function clearFilters() {
        setSearch('')
        setStatusFilter('all')
        setPriorityFilter('all')
        setProjectFilter('all')
        setSortBy('dueDate')
        setSmartFilter('all')
        setSelectedIds([])
    }

    function openCreateModal() {
        setEditingTask(null)
        setModalDefaults({ status: 'todo', dueDate: '' })
        setModalOpen(true)
    }

    function openEditModal(task) {
        setEditingTask(task)
        setModalOpen(true)
    }

    function exportTasksToCsv() {
        const csv = serializeTasksToCsv(filteredTasks, projects)
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = `flowforge-tasks-${new Date().toISOString().slice(0, 10)}.csv`
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        URL.revokeObjectURL(url)
        toast.success(`Exported ${filteredTasks.length} task${filteredTasks.length === 1 ? '' : 's'} to CSV.`)
    }


    function handleDelete(task) {
        if (!window.confirm(`Delete "${task.title}"? This action cannot be undone.`)) {
            return
        }

        try {
            const snapshot = { ...task, labels: [...(task.labels ?? [])], comments: [...(task.comments ?? [])] }
            const deleted = deleteTask(task.id)

            if (deleted) {
                setSelectedIds((current) => current.filter((id) => id !== task.id))
                toast.action('Task deleted.', 'Undo', () => {
                    try { restoreDeletedTask(snapshot); toast.success('Task restored successfully.') }
                    catch (error) { toast.error(error.message || 'Could not restore task.') }
                })
            } else {
                toast.error('Task could not be found.')
            }
        } catch (error) {
            toast.error(error.message || 'Failed to delete task.')
        }
    }


    const selectClass =
        'min-h-10 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 text-sm text-[var(--app-text)] outline-none focus:border-[var(--accent)]'

    return (
        <div className="mx-auto w-full max-w-[1400px] space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#85867d]">Workspace</p>
                    <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[var(--app-text)] sm:text-[2.65rem]">My Tasks</h1>
                    <p className="mt-2 text-sm text-[#85867d]">
                        Organize your work, track priorities, and keep moving forward.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" onClick={exportTasksToCsv} disabled={filteredTasks.length === 0} title="Export the currently filtered tasks">
                        <Download size={15} /> Export CSV
                    </Button>
                    <Button onClick={openCreateModal}>
                        <Plus size={16} /> New task
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    { label: 'All tasks', value: tasks.length },
                    { label: 'In progress', value: tasks.filter((task) => task.status === 'in-progress').length },
                    { label: 'Completed', value: tasks.filter((task) => task.status === 'done').length },
                    { label: 'Overdue', value: tasks.filter((task) => isTaskOverdue(task)).length },
                ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-transform duration-200 hover:-translate-y-0.5 sm:p-5">
                        <p className="text-sm text-[var(--text-muted)]">{item.label}</p>
                        <p className="mt-2 text-2xl font-semibold text-[var(--app-text)]">{item.value}</p>
                    </div>
                ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick task views">
                    <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]"><Zap size={14} /> QUICK VIEWS</span>
                    {[
                        { id: 'all', label: 'All tasks' },
                        { id: 'due-soon', label: 'Due soon', icon: CalendarClock },
                        { id: 'overdue', label: 'Overdue', icon: CircleAlert },
                        { id: 'completed', label: 'Completed', icon: CheckSquare },
                    ].map((view) => {
                        const Icon = view.icon
                        return <button key={view.id} type="button" aria-pressed={smartFilter === view.id} onClick={() => setSmartFilter(view.id)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all ${smartFilter === view.id ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-sm' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'}`}>{Icon && <Icon size={13} />}{view.label}</button>
                    })}
                </div>
                <button type="button" onClick={() => setDensity((current) => current === 'comfortable' ? 'compact' : 'comfortable')} aria-pressed={density === 'compact'} className="inline-flex min-h-9 items-center gap-2 self-start rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] sm:self-auto"><LayoutGrid size={14} /> {density === 'compact' ? 'Comfortable view' : 'Compact view'}</button>
            </div>

            <section data-density={density} className="task-workspace overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
                <div className="space-y-4 border-b border-[#eaeae4] p-4 sm:p-5">
                    <div className="relative">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#92938a]" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search tasks, descriptions, or labels..."
                            aria-label="Search tasks"
                            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] pl-10 pr-4 text-sm text-[var(--app-text)] outline-none focus:border-[var(--accent)]"
                        />
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-[#85867d]">
                        <SlidersHorizontal size={15} /> FILTERS
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={selectClass}>
                            <option value="all">All statuses</option>
                            {TASK_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                        </select>

                        <select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className={selectClass}>
                            <option value="all">All priorities</option>
                            {TASK_PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>)}
                        </select>

                        <select aria-label="Filter by project" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className={selectClass}>
                            <option value="all">All projects</option>
                            <option value="unassigned">No project</option>
                            {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                        </select>

                        <select aria-label="Sort tasks" value={sortBy} onChange={(event) => setSortBy(event.target.value)} className={selectClass}>
                            <option value="dueDate">Sort: Due date</option>
                            <option value="priority">Sort: Priority</option>
                            <option value="title">Sort: Title</option>
                            <option value="createdAt">Sort: Newest first</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-col gap-3 px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-[var(--text-muted)]">
                            Showing <span className="font-semibold text-[var(--app-text)]">{filteredTasks.length}</span> of {tasks.length} tasks
                        </p>
                        <button type="button" onClick={toggleVisibleSelection} disabled={!filteredTasks.length} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--app-text)] transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-40">
                            <CheckSquare size={14} /> {filteredTasks.length > 0 && filteredTasks.every((task) => selectedIds.includes(task.id)) ? 'Deselect visible' : 'Select visible'}
                        </button>
                    </div>
                    {selectedIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3" role="region" aria-label="Bulk task actions">
                            <span className="mr-auto text-sm font-semibold text-[var(--app-text)]">{selectedIds.length} selected</span>
                            <select aria-label="Set selected task status" defaultValue="" onChange={(event) => { if (event.target.value) updateSelectedStatus(event.target.value); event.target.value = '' }} className={selectClass}>
                                <option value="">Change status…</option>
                                {TASK_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                            </select>
                            <select aria-label="Set selected task priority" defaultValue="" onChange={(event) => { if (event.target.value) updateSelectedPriority(event.target.value); event.target.value = '' }} className={selectClass}>
                                <option value="">Change priority…</option>
                                {TASK_PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>)}
                            </select>
                            <Button variant="danger" onClick={deleteSelectedTasks}><Trash2 size={14} /> Delete selected</Button>
                            <button type="button" aria-label="Clear selection" title="Clear selection" onClick={() => setSelectedIds([])} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface)]"><X size={15} /></button>
                        </div>
                    )}
                    <span className="hidden items-center gap-1 text-xs text-[#85867d] sm:flex">
                        <ArrowUpDown size={13} /> Sorted by {sortBy === 'createdAt' ? 'newest' : sortBy}
                    </span>
                </div>

                {filteredTasks.length === 0 ? (
                    <div className="flex flex-col items-center px-6 py-16 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f2f2ec] text-[#77796c]">
                            <ListTodo size={22} />
                        </div>
                        <h2 className="mt-4 font-semibold text-[#303129]">No tasks found</h2>
                        <p className="mt-1 max-w-sm text-sm text-[var(--text-muted)]">
                            Try changing your search or filters, or create a new task.
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                            <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
                            <Button onClick={openCreateModal}><Plus size={15} /> Create task</Button>
                        </div>
                    </div>
                ) : (
                    <div className="divide-y divide-[#efefe9]">
                        {filteredTasks.map((task) => {
                            const project = projects.find((item) => item.id === task.projectId)
                            const overdue = isTaskOverdue(task)

                            return (
                                <article key={task.id} data-compactable="true" className={`task-row p-4 transition-colors hover:bg-[var(--surface-muted)] sm:px-5 ${selectedIds.includes(task.id) ? 'bg-[var(--surface-muted)]' : ''}`}>
                                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start gap-3">
                                                <input type="checkbox" checked={selectedIds.includes(task.id)} onChange={() => toggleTaskSelection(task.id)} aria-label={`Select ${task.title}`} title="Select task for bulk actions" className="mt-1 h-4 w-4 shrink-0 accent-indigo-500" />
                                                <input
                                                    type="checkbox"
                                                    checked={task.status === 'done'}
                                                    onChange={(event) => setTaskStatus(task.id, event.target.checked ? 'done' : 'todo')}
                                                    aria-label={`Mark ${task.title} ${task.status === 'done' ? 'incomplete' : 'complete'}`}
                                                    className="mt-1 h-4 w-4 shrink-0 accent-[#526347]"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <Link
                                                        to={`/tasks/${task.id}`}
                                                        className={`font-semibold text-[var(--app-text)] hover:text-[var(--accent)] ${task.status === 'done' ? 'line-through opacity-60' : ''}`}
                                                    >
                                                        {task.title}
                                                    </Link>
                                                    {task.description && (
                                                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-[var(--text-muted)]">{task.description}</p>
                                                    )}

                                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                                        <span className={`rounded-lg px-2.5 py-1 text-xs font-medium ${statusStyles[task.status] ?? statusStyles.todo}`}>
                                                            {STATUS_LABELS[task.status] ?? task.status}
                                                        </span>
                                                        <span className={`rounded-lg px-2.5 py-1 text-xs font-medium ${priorityStyles[task.priority] ?? priorityStyles.medium}`}>
                                                            {PRIORITY_LABELS[task.priority] ?? task.priority} priority
                                                        </span>
                                                        {project && (
                                                            <span className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
                                                                {project.name}
                                                            </span>
                                                        )}
                                                        {(task.labels ?? []).map((label) => (
                                                            <span key={label} className="rounded-lg bg-[var(--surface-muted)] px-2 py-1 text-xs text-[var(--text-muted)]">{label}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">

                                            <div className={`flex items-center gap-1.5 text-xs ${overdue ? 'font-semibold text-red-500' : 'text-[var(--text-muted)]'}`}>

                                                {overdue ? <CircleAlert size={14} /> : <CalendarDays size={14} />}
                                                {overdue ? 'Overdue · ' : ''}{formatDate(task.dueDate)}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button type="button" title="Edit task" aria-label={`Edit ${task.title}`} onClick={() => openEditModal(task)} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--app-text)]">
                                                    <Pencil size={15} />
                                                </button>
                                                <button type="button" title="Duplicate task" aria-label={`Duplicate ${task.title}`}
                                                    onClick={() => {
                                                        try {
                                                            const duplicated = duplicateTask(task.id)
                                                            toast.success(`"${duplicated.title}" duplicated successfully.`)
                                                        } catch (error) {
                                                            toast.error(error.message || 'Failed to duplicate task.')
                                                        }
                                                    }} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--app-text)]">
                                                    <Copy size={15} />
                                                </button>
                                                <button type="button" title="Delete task" aria-label={`Delete ${task.title}`} onClick={() => handleDelete(task)} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500">
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                )}
            </section>

            <TaskFormModal
                open={modalOpen}
                task={editingTask}
                defaults={modalDefaults}
                onClose={() => {
                    setModalOpen(false)
                    setEditingTask(null)
                }}
            />
        </div>
    )
}
