
import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  FolderKanban,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Copy,
  Trash2,
  X,
  CalendarDays,
  CheckCircle2,
} from 'lucide-react'
import { useWorkspaceStore } from '../store/workspaceStore'
import Button from '../components/ui/Button'
import { toast } from '../utils/toast'

const initialForm = {
  name: '',
  description: '',
  color: '#71865b',
  dueDate: '',
}

const colors = [
  '#71865b',
  '#5277a7',
  '#b77945',
  '#8b6caf',
  '#c15d67',
]

function ProjectModal({ project, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    ...initialForm,
    name: project?.name || '',
    description: project?.description || '',
    color: project?.color || '#71865b',
    dueDate: project?.dueDate || '',
  }))

  const [saving, setSaving] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()

    if (!form.name.trim()) {
      toast.error('Project name is required.')
      return
    }

    setSaving(true)

    try {
      onSave({
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
      })
      onClose()
    } catch (error) {
      toast.error(error.message || 'Could not save project.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--app-text)] shadow-2xl sm:p-6"
      >
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              {project ? 'Edit project' : 'Create project'}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Organize your work in one place.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold">
              Project name *
            </span>
            <input
              autoFocus
              required
              maxLength={80}
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="e.g. Website Redesign"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-sm outline-none focus:border-[#81936d]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold">
              Description
            </span>
            <textarea
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="What is this project about?"
              className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-sm outline-none focus:border-[#81936d]"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold">
              Project color
            </span>
            <div className="flex flex-wrap gap-3">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Choose ${color}`}
                  aria-pressed={form.color === color}
                  onClick={() => setForm({ ...form, color })}
                  className={`h-8 w-8 rounded-full transition ${
                    form.color === color
                      ? 'ring-2 ring-offset-2 ring-offset-[var(--surface)] ring-[var(--app-text)]'
                      : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold">
              Target date
            </span>
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) =>
                setForm({ ...form, dueDate: event.target.value })
              }
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-sm outline-none focus:border-[#81936d]"
            />
          </label>
        </div>

        <div className="mt-7 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </div>
  )
}

function ProjectCard({
  project,
  taskCount,
  completedCount,
  onEdit,
  onDuplicate,
  onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const progress = taskCount
    ? Math.round((completedCount / taskCount) * 100)
    : 0

  return (
    <article data-compactable="true" className="relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${project.color || '#71865b'}20`,
            color: project.color || '#71865b',
          }}
        >
          <FolderKanban size={21} />
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label={`Options for ${project.name}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
            className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          >
            <MoreHorizontal size={19} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-10 z-20 w-44 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onEdit(project)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-muted)]"
              >
                <Pencil size={15} /> Edit project
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onDuplicate(project)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-muted)]"
              >
                <Copy size={15} /> Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onDelete(project)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 size={15} /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <h3 className="mt-5 break-words text-base font-semibold">
        {project.name}
      </h3>
      <p className="mt-2 min-h-10 whitespace-pre-wrap break-words text-sm leading-5 text-[var(--text-muted)]">
        {project.description || 'No description added yet.'}
      </p>

      <div className="mt-5 flex items-center justify-between text-xs">
        <span className="text-[var(--text-muted)]">
          {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
        </span>
        <span className="font-semibold">{progress}%</span>
      </div>

      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]"
        role="progressbar"
        aria-label={`${project.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${progress}%`,
            backgroundColor: project.color || '#71865b',
          }}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={14} />
          {completedCount} completed
        </span>
        {project.dueDate && (
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} />
            {new Date(`${project.dueDate}T00:00:00`).toLocaleDateString(
              undefined,
              { month: 'short', day: 'numeric', year: 'numeric' },
            )}
          </span>
        )}
      </div>
    </article>
  )
}

export default function ProjectsPage() {
  const location = useLocation()
  const projects = useWorkspaceStore((state) => state.projects)
  const tasks = useWorkspaceStore((state) => state.tasks)
  const createProject = useWorkspaceStore((state) => state.createProject)
  const updateProject = useWorkspaceStore((state) => state.updateProject)
  const duplicateProject = useWorkspaceStore((state) => state.duplicateProject)
  const deleteProject = useWorkspaceStore((state) => state.deleteProject)

  const [search, setSearch] = useState(location.state?.searchQuery || '')

  useEffect(() => {
    if (location.state?.searchQuery) {
      setSearch(location.state.searchQuery)
    }
  }, [location.key, location.state])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState(null)

  const projectStats = useMemo(() => {
    const stats = new Map()

    for (const project of projects) {
      const projectTasks = tasks.filter(
        (task) => task.projectId === project.id,
      )
      stats.set(project.id, {
        taskCount: projectTasks.length,
        completedCount: projectTasks.filter(
          (task) => task.status === 'done',
        ).length,
      })
    }

    return stats
  }, [projects, tasks])

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase()

    return [...projects]
      .filter((project) => {
        if (!query) return true

        return [project.name, project.description]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [projects, search])

  function openCreateModal() {
    setEditingProject(null)
    setModalOpen(true)
  }

  function handleSave(form) {
    if (editingProject) {
      updateProject(editingProject.id, form)
      toast.success('Project updated successfully.')
    } else {
      createProject(form)
      toast.success('Project created successfully.')
    }
  }

  function handleDuplicate(project) {
    try {
      const duplicated = duplicateProject(project.id)
      if (duplicated) {
        toast.success('Project duplicated successfully.')
      } else {
        toast.error('Could not duplicate project.')
      }
    } catch (error) {
      toast.error(error.message || 'Could not duplicate project.')
    }
  }

  function handleDelete(project) {
    const linkedTasks = tasks.filter(
      (task) => task.projectId === project.id,
    ).length

    const warning = linkedTasks
      ? `This project has ${linkedTasks} linked task(s). Deleting it may affect those tasks. Continue?`
      : `Delete "${project.name}"? This cannot be undone.`

    if (!window.confirm(warning)) return

    try {
      const deleted = deleteProject(project.id)

      if (deleted === false) {
        toast.error('Project could not be found.')
        return
      }

      toast.success('Project deleted.')
    } catch (error) {
      toast.error(error.message || 'Could not delete project.')
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Projects
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Organize tasks and track progress across your projects.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus size={16} />
          New project
        </Button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-sm text-[var(--text-muted)]">Total projects</p>
          <p className="mt-2 text-2xl font-semibold">{projects.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-sm text-[var(--text-muted)]">Total tasks</p>
          <p className="mt-2 text-2xl font-semibold">{tasks.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-sm text-[var(--text-muted)]">Completed tasks</p>
          <p className="mt-2 text-2xl font-semibold">
            {tasks.filter((task) => task.status === 'done').length}
          </p>
        </div>
      </section>

      <section className="space-y-5">
        <label className="flex h-11 max-w-md items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5">
          <Search size={17} className="shrink-0 text-[var(--text-subtle)]" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-subtle)]"
          />
        </label>

        {filteredProjects.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => {
              const stats = projectStats.get(project.id) || {
                taskCount: 0,
                completedCount: 0,
              }

              return (
                <ProjectCard
                  key={project.id}
                  project={project}
                  {...stats}
                  onEdit={(selected) => {
                    setEditingProject(selected)
                    setModalOpen(true)
                  }}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                />
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-14 text-center">
            <FolderKanban
              size={34}
              className="mx-auto text-[var(--text-subtle)]"
            />
            <h3 className="mt-4 text-base font-semibold">
              {search ? 'No projects found' : 'No projects yet'}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--text-muted)]">
              {search
                ? 'Try another search term.'
                : 'Create your first project to start organizing your work.'}
            </p>
            {!search && (
              <Button className="mt-5" onClick={openCreateModal}>
                <Plus size={16} />
                Create project
              </Button>
            )}
          </div>
        )}
      </section>

      {modalOpen && (
        <ProjectModal
          project={editingProject}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
