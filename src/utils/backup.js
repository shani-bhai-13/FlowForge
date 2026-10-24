const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const TASK_STATUSES = new Set(['backlog', 'todo', 'in-progress', 'done'])
const TASK_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent'])
const DEFAULT_PREFERENCES = {
  theme: 'light',
  weekStartsOn: 'monday',
  compactMode: false,
  animations: true,
  showCompletedTasks: true,
  defaultTaskView: 'list',
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isText(value, maxLength, { optional = false, allowEmpty = true } = {}) {
  if (value === undefined && optional) return true
  return typeof value === 'string' && value.length <= maxLength && (allowEmpty || value.trim().length > 0)
}

function validDate(value) {
  if (value === undefined || value === '') return true
  if (typeof value !== 'string' || value.length > 40) return false

  // Date.parse normalizes some impossible ISO dates (for example February 30)
  // instead of rejecting them. Validate the calendar portion before parsing any
  // optional time/offset so imports and API validation agree on real dates.
  const datePart = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T| )/)
  if (datePart) {
    const parsedDate = new Date(`${datePart[1]}T00:00:00.000Z`)
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== datePart[1]) return false
  }
  return !Number.isNaN(Date.parse(value))
}

export function validateWorkspaceBackup(payload) {
  if (!isRecord(payload)) return { valid: false, message: 'The backup must be a JSON object.' }
  if (payload.app !== 'FlowForge' || payload.formatVersion !== 1) {
    return { valid: false, message: 'This is not a supported FlowForge backup file.' }
  }
  const { tasks, projects, activities, preferences } = payload
  if (!Array.isArray(tasks) || tasks.length > 2000) return { valid: false, message: 'Backup tasks are missing or exceed the 2,000-task limit.' }
  if (!Array.isArray(projects) || projects.length > 500) return { valid: false, message: 'Backup projects are missing or exceed the 500-project limit.' }
  if (!Array.isArray(activities) || activities.length > 1000) return { valid: false, message: 'Backup activities are missing or exceed the 1,000-activity limit.' }
  if (!isRecord(preferences)) return { valid: false, message: 'Backup preferences are missing or invalid.' }

  const projectIds = new Set()
  for (const project of projects) {
    if (!isRecord(project) || !isText(project.id, 128, { allowEmpty: false }) || !isText(project.name, 200, { allowEmpty: false }) || !isText(project.description ?? '', 10000) || !isText(project.color, 40, { optional: true }) || !isText(project.owner, 120, { optional: true }) || !validDate(project.dueDate) || !validDate(project.createdAt)) {
      return { valid: false, message: 'A project in this backup has invalid or missing fields.' }
    }
    if (projectIds.has(project.id)) return { valid: false, message: 'The backup contains duplicate project IDs.' }
    projectIds.add(project.id)
  }

  const taskIds = new Set()
  for (const task of tasks) {
    if (!isRecord(task) || !isText(task.id, 128, { allowEmpty: false }) || !isText(task.title, 200, { allowEmpty: false }) || !isText(task.description ?? '', 10000) || !isText(task.assignee ?? '', 120) || !validDate(task.dueDate) || !validDate(task.createdAt) || !validDate(task.updatedAt) || !TASK_STATUSES.has(task.status) || !TASK_PRIORITIES.has(task.priority) || !(task.projectId === undefined || task.projectId === null || (typeof task.projectId === 'string' && task.projectId.length <= 128))) {
      return { valid: false, message: 'A task in this backup has invalid or missing fields.' }
    }
    if (taskIds.has(task.id)) return { valid: false, message: 'The backup contains duplicate task IDs.' }
    taskIds.add(task.id)
    if (task.projectId && !projectIds.has(task.projectId)) return { valid: false, message: 'A task refers to a project that does not exist in this backup.' }
    if (task.labels !== undefined && (!Array.isArray(task.labels) || task.labels.length > 30 || task.labels.some((label) => !isText(label, 50, { allowEmpty: false })))) {
      return { valid: false, message: 'A task contains invalid labels.' }
    }
    if (task.comments !== undefined) {
      if (!Array.isArray(task.comments) || task.comments.length > 500) {
        return { valid: false, message: 'A task contains invalid comments.' }
      }
      const commentIds = new Set()
      for (const comment of task.comments) {
        if (!isRecord(comment) || !isText(comment.body, 5000, { allowEmpty: false }) || !isText(comment.id, 128, { optional: true, allowEmpty: false }) || !isText(comment.author, 120, { optional: true }) || !validDate(comment.createdAt)) {
          return { valid: false, message: 'A task contains invalid comments.' }
        }
        if (comment.id && commentIds.has(comment.id)) {
          return { valid: false, message: 'A task contains duplicate comment IDs.' }
        }
        if (comment.id) commentIds.add(comment.id)
      }
    }
  }

  const activityIds = new Set()
  for (const activity of activities) {
    if (!isRecord(activity) || !isText(activity.message, 1000, { allowEmpty: false }) || !isText(activity.id, 128, { optional: true, allowEmpty: false }) || !isText(activity.type, 100, { optional: true }) || !(activity.taskId === undefined || activity.taskId === null || (typeof activity.taskId === 'string' && activity.taskId.length > 0 && activity.taskId.length <= 128)) || !(activity.projectId === undefined || activity.projectId === null || (typeof activity.projectId === 'string' && activity.projectId.length > 0 && activity.projectId.length <= 128)) || !validDate(activity.createdAt)) {
      return { valid: false, message: 'An activity entry in this backup is invalid.' }
    }
    if (activity.id && activityIds.has(activity.id)) {
      return { valid: false, message: 'The backup contains duplicate activity IDs.' }
    }
    if (activity.id) activityIds.add(activity.id)
  }

  const allowedPreferences = new Set(Object.keys(DEFAULT_PREFERENCES))
  if (Object.keys(preferences).some((key) => !allowedPreferences.has(key))) return { valid: false, message: 'The backup contains unsupported preference settings.' }
  const mergedPreferences = { ...DEFAULT_PREFERENCES, ...preferences }
  if (!['light', 'dark'].includes(mergedPreferences.theme) || !['monday', 'sunday'].includes(mergedPreferences.weekStartsOn) || !['list', 'board', 'calendar'].includes(mergedPreferences.defaultTaskView) || ['compactMode', 'animations', 'showCompletedTasks'].some((key) => typeof mergedPreferences[key] !== 'boolean')) {
    return { valid: false, message: 'The backup contains invalid preferences.' }
  }

  // Rebuild imported records from an explicit allow-list. Validation alone is
  // not enough: retaining unknown properties could smuggle arbitrary fields into
  // persisted client state and create confusing data that the API later strips.
  const pickDefined = (record, keys) => Object.fromEntries(
    keys.filter((key) => record[key] !== undefined).map((key) => [key, record[key]]),
  )

  const cleanTasks = tasks.map((task) => ({
    ...pickDefined(task, ['id', 'description', 'projectId', 'status', 'priority', 'dueDate', 'assignee', 'createdAt', 'updatedAt']),
    id: task.id,
    title: task.title.trim(),
    description: (task.description ?? '').trim(),
    projectId: task.projectId ?? null,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ?? '',
    labels: [...new Set((task.labels ?? []).map((label) => label.trim()).filter(Boolean))],
    assignee: (task.assignee ?? '').trim(),
    comments: (task.comments ?? []).map((comment) => ({
      ...pickDefined(comment, ['id', 'author', 'createdAt']),
      body: comment.body.trim(),
      ...(comment.author !== undefined ? { author: comment.author.trim() } : {}),
    })),
  }))
  const cleanProjects = projects.map((project) => ({
    ...pickDefined(project, ['id', 'description', 'color', 'dueDate', 'owner', 'createdAt']),
    id: project.id,
    name: project.name.trim(),
    description: (project.description ?? '').trim(),
    dueDate: project.dueDate ?? '',
    ...(project.owner !== undefined ? { owner: project.owner.trim() } : {}),
  }))
  const cleanActivities = activities.map((activity) => ({
    ...pickDefined(activity, ['id', 'type', 'taskId', 'projectId', 'createdAt']),
    message: activity.message.trim(),
  }))

  return {
    valid: true,
    workspace: {
      tasks: cleanTasks,
      projects: cleanProjects,
      activities: cleanActivities,
      preferences: mergedPreferences,
    },
  }
}

export async function readWorkspaceBackup(file) {
  if (!file) throw new Error('Choose a backup file first.')
  if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup files must be 5 MB or smaller.')
  let payload
  try {
    payload = JSON.parse(await file.text())
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  const result = validateWorkspaceBackup(payload)
  if (!result.valid) throw new Error(result.message)
  return result.workspace
}
