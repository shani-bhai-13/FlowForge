
export const TASK_STATUSES = [
  'backlog',
  'todo',
  'in-progress',
  'done',
]

export const TASK_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
]

export const STATUS_LABELS = {
  backlog: 'Backlog',
  todo: 'To Do',
  'in-progress': 'In Progress',
  done: 'Done',
}

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

export function createId(prefix = 'item') {
  const uuid = globalThis.crypto?.randomUUID?.()

  if (uuid) {
    return `${prefix}-${uuid}`
  }

  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`
}

export function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function getProjectProgress(projectId, tasks) {
  const projectTasks = tasks.filter(
    (task) => task.projectId === projectId,
  )

  if (projectTasks.length === 0) {
    return 0
  }

  const completed = projectTasks.filter(
    (task) => task.status === 'done',
  ).length

  return Math.round((completed / projectTasks.length) * 100)
}

export function getTaskCounts(tasks) {
  return {
    total: tasks.length,
    backlog: tasks.filter((task) => task.status === 'backlog').length,
    todo: tasks.filter((task) => task.status === 'todo').length,
    inProgress: tasks.filter((task) => task.status === 'in-progress').length,
    completed: tasks.filter((task) => task.status === 'done').length,
    overdue: tasks.filter(
      (task) =>
        task.status !== 'done' &&
        task.dueDate &&
        task.dueDate < getToday(),
    ).length,
  }
}

export function isTaskOverdue(task, today = getToday()) {
  return Boolean(
    task.dueDate &&
    task.status !== 'done' &&
    task.dueDate < today,
  )
}
