import { z } from 'zod'

const safeText = (max = 5000) => z.string().max(max)
const id = z.string().min(1).max(128)
const dateString = z.string().max(40).refine((value) => {
  if (value === '') return true
  // Date.parse accepts and normalizes impossible ISO calendar dates when a time
  // is attached, so validate the date component independently first.
  const datePart = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T| )/)
  if (datePart) {
    const parsedDate = new Date(`${datePart[1]}T00:00:00.000Z`)
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== datePart[1]) return false
  }
  return !Number.isNaN(Date.parse(value))
}, 'Date must be a valid date string.')

export const taskSchema = z.object({
  id,
  title: z.string().trim().min(1).max(200),
  description: safeText(10000).optional().default(''),
  projectId: id.nullable().optional().default(null),
  status: z.enum(['backlog', 'todo', 'in-progress', 'done']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  dueDate: dateString.optional().default(''),
  labels: z.array(z.string().trim().min(1).max(50)).max(30).optional().default([]),
  assignee: z.string().max(120).optional().default(''),
  comments: z.array(z.object({
    id: id.optional(),
    author: z.string().trim().max(120).optional(),
    body: z.string().trim().min(1).max(5000),
    createdAt: dateString.optional(),
  }).strip()).max(500).optional().default([]).superRefine((comments, ctx) => {
    const ids = new Set()
    comments.forEach((comment, index) => {
      if (!comment.id) return
      if (ids.has(comment.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [index, 'id'], message: 'Comment IDs must be unique within a task.' })
      ids.add(comment.id)
    })
  }),
  createdAt: dateString.optional(),
  updatedAt: dateString.optional(),
}).strip()

export const projectSchema = z.object({
  id,
  name: z.string().trim().min(1).max(200),
  description: safeText(10000).optional().default(''),
  color: z.string().max(40).optional(),
  dueDate: dateString.optional().default(''),
  owner: z.string().max(120).optional(),
  createdAt: dateString.optional(),
}).strip()

export const activitySchema = z.object({
  id: id.optional(),
  type: z.string().max(100).optional(),
  message: z.string().trim().min(1).max(1000),
  taskId: id.nullable().optional(),
  projectId: id.nullable().optional(),
  createdAt: dateString.optional(),
}).strip()

export const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark']).optional(),
  weekStartsOn: z.enum(['monday', 'sunday']).optional(),
  compactMode: z.boolean().optional(),
  animations: z.boolean().optional(),
  showCompletedTasks: z.boolean().optional(),
  defaultTaskView: z.enum(['list', 'board', 'calendar']).optional(),
}).strict()

export const workspaceSchema = z.object({
  tasks: z.array(taskSchema).max(2000),
  projects: z.array(projectSchema).max(500),
  activities: z.array(activitySchema).max(1000),
  preferences: preferencesSchema,
}).strict().superRefine((workspace, ctx) => {
  const projectIds = new Set(workspace.projects.map((project) => project.id))
  const taskIds = new Set()
  workspace.tasks.forEach((task, index) => {
    if (taskIds.has(task.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tasks', index, 'id'], message: 'Task IDs must be unique.' })
    taskIds.add(task.id)
    if (task.projectId && !projectIds.has(task.projectId)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tasks', index, 'projectId'], message: 'Task references an unknown project.' })
    }
  })
  const projectIdList = workspace.projects.map((project) => project.id)
  if (new Set(projectIdList).size !== projectIdList.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['projects'], message: 'Project IDs must be unique.' })
  }
  const activityIds = new Set()
  workspace.activities.forEach((activity, index) => {
    if (!activity.id) return
    if (activityIds.has(activity.id)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['activities', index, 'id'], message: 'Activity IDs must be unique.' })
    }
    activityIds.add(activity.id)
  })
})

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 UTF-8 bytes.'),
}).strict()

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 UTF-8 bytes.'),
}).strict()
