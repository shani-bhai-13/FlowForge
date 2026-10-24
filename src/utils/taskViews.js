const DAY_MS = 24 * 60 * 60 * 1000

function parseDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime()) || date.getFullYear() !== Number(value.slice(0, 4)) || date.getMonth() + 1 !== Number(value.slice(5, 7)) || date.getDate() !== Number(value.slice(8, 10))) return null
  return date
}


const normalizeSearchText = (value) => typeof value === 'string' ? value.toLocaleLowerCase() : ''

/** Search task content and related metadata without repeatedly scanning projects. */
export function matchesTaskSearch(task, query, projectName = '') {
  const normalizedQuery = normalizeSearchText(query).trim()
  if (!normalizedQuery) return true
  if (!task || typeof task !== 'object') return false

  const searchableValues = [
    task.title,
    task.description,
    task.assignee,
    task.status,
    task.priority,
    task.dueDate,
    projectName,
    ...(Array.isArray(task.labels) ? task.labels : []),
  ]
  return searchableValues.some((value) => normalizeSearchText(value).includes(normalizedQuery))
}

/** Match a task against built-in quick views. `now` is injectable for tests. */
export function matchesQuickView(task, view = 'all', now = new Date()) {
  if (!task || typeof task !== 'object') return false
  if (view === 'all') return true
  if (view === 'completed') return task.status === 'done'

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  if (view === 'overdue') {
    const dueDate = parseDateKey(task.dueDate)
    return Boolean(dueDate && task.status !== 'done' && task.dueDate < todayKey)
  }
  if (view !== 'due-soon' || task.status === 'done' || !task.dueDate) return false

  const dueDate = parseDateKey(task.dueDate)
  if (!dueDate) return false
  return dueDate >= today && dueDate <= new Date(today.getTime() + 7 * DAY_MS)
}
