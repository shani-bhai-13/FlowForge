
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import Button from '../../../components/ui/Button'
import { toast } from '../../../utils/toast'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  STATUS_LABELS,
  PRIORITY_LABELS,
} from '../../../utils/workspace'

const emptyForm = {
  title: '',
  description: '',
  projectId: '',
  status: 'todo',
  priority: 'medium',
  dueDate: '',
  assignee: 'Zeeshan',
  labels: '',
}

const fieldClass =
  'mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--app-text)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-glow)]'

export default function TaskFormModal({
  open,
  onClose,
  task = null,
  defaults = {},
}) {
  const projects = useWorkspaceStore((state) => state.projects)
  const createTask = useWorkspaceStore((state) => state.createTask)
  const updateTask = useWorkspaceStore((state) => state.updateTask)

  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return

    setForm(
      task
        ? {
            title: task.title ?? '',
            description: task.description ?? '',
            projectId: task.projectId ?? '',
            status: task.status ?? 'todo',
            priority: task.priority ?? 'medium',
            dueDate: task.dueDate ?? '',
            assignee: task.assignee ?? 'Zeeshan',
            labels: (task.labels ?? []).join(', '),
          }
        : {
            ...emptyForm,
            projectId: projects[0]?.id ?? '',
            status: TASK_STATUSES.includes(defaults.status) ? defaults.status : 'todo',
            dueDate: typeof defaults.dueDate === 'string' ? defaults.dueDate : '',
          },
    )

    setError('')
    setSaving(false)
  }, [open, task, projects, defaults])

  if (!open) return null

  function handleChange(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))

    if (name === 'title') setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (saving) return

    const title = form.title.trim()

    if (!title) {
      setError('Task title is required.')
      toast.error('Please enter a task title.')
      return
    }

    const labels = [
      ...new Set(
        form.labels
          .split(',')
          .map((label) => label.trim())
          .filter(Boolean),
      ),
    ]

    const payload = {
      title,
      description: form.description.trim(),
      projectId: form.projectId || null,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate,
      assignee: form.assignee.trim() || 'Zeeshan',
      labels,
    }

    setSaving(true)
    setError('')

    try {
      if (task) {
        updateTask(task.id, payload)
        toast.success('Task updated successfully.')
      } else {
        createTask(payload)
        toast.success('Task created successfully.')
      }

      onClose()
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : 'Unable to save this task.'

      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-0 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose()
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        className="task-form-dialog max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--app-text)] shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="task-form-title"
              className="text-xl font-semibold text-[var(--app-text)]"
            >
              {task ? 'Edit task' : 'Create a task'}
            </h2>

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Add the details you need to keep work moving.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close task form"
            className="icon-button rounded-lg p-2 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="task-title"
              className="text-sm font-medium text-[var(--app-text)]"
            >
              Task title *
            </label>

            <input
              id="task-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={120}
              autoFocus
              placeholder="e.g. Build responsive navigation"
              className={fieldClass}
            />
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="text-sm font-medium text-[var(--app-text)]"
            >
              Description
            </label>

            <textarea
              id="task-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              maxLength={2000}
              placeholder="What needs to be done?"
              className={`${fieldClass} resize-y`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-project"
                className="text-sm font-medium text-[var(--app-text)]"
              >
                Project
              </label>

              <select
                id="task-project"
                name="projectId"
                value={form.projectId}
                onChange={handleChange}
                className={fieldClass}
              >
                <option value="">No project</option>

                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-status"
                className="text-sm font-medium text-[var(--app-text)]"
              >
                Status
              </label>

              <select
                id="task-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className={fieldClass}
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="text-sm font-medium text-[var(--app-text)]"
              >
                Priority
              </label>

              <select
                id="task-priority"
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className={fieldClass}
              >
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-due-date"
                className="text-sm font-medium text-[var(--app-text)]"
              >
                Due date
              </label>

              <input
                id="task-due-date"
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="task-assignee"
                className="text-sm font-medium text-[var(--app-text)]"
              >
                Assignee
              </label>

              <input
                id="task-assignee"
                name="assignee"
                value={form.assignee}
                onChange={handleChange}
                maxLength={80}
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="task-labels"
                className="text-sm font-medium text-[var(--app-text)]"
              >
                Labels
              </label>

              <input
                id="task-labels"
                name="labels"
                value={form.labels}
                onChange={handleChange}
                maxLength={300}
                placeholder="Design, Frontend, Bug"
                className={fieldClass}
              />

              <p className="mt-1 text-xs text-[#85867d]">
                Separate labels with commas.
              </p>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-[#eaeae4] pt-4">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              disabled={saving}
            >
              {task ? 'Save changes' : 'Create task'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
