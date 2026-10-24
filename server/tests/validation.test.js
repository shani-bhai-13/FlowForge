import test from 'node:test'
import assert from 'node:assert/strict'
import { workspaceSchema, registerSchema, loginSchema } from '../src/utils/validation.js'

const baseWorkspace = () => ({
  tasks: [{ id: 'task-1', title: 'Ship dashboard', projectId: 'project-1', status: 'in-progress', priority: 'high', labels: [], comments: [] }],
  projects: [{ id: 'project-1', name: 'Website', description: '' }],
  activities: [{ id: 'activity-1', message: 'Created task' }],
  preferences: { theme: 'dark', defaultTaskView: 'board' },
})

test('accepts a valid workspace snapshot', () => {
  assert.equal(workspaceSchema.safeParse(baseWorkspace()).success, true)
})

test('rejects malformed task title and unknown status', () => {
  const payload = baseWorkspace()
  payload.tasks[0].title = '   '
  payload.tasks[0].status = 'magical'
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('rejects a task linked to a project outside the workspace', () => {
  const payload = baseWorkspace()
  payload.tasks[0].projectId = 'missing-project'
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('rejects duplicate task and project IDs', () => {
  const payload = baseWorkspace()
  payload.tasks.push({ ...payload.tasks[0] })
  assert.equal(workspaceSchema.safeParse(payload).success, false)
  const projects = baseWorkspace()
  projects.projects.push({ ...projects.projects[0] })
  assert.equal(workspaceSchema.safeParse(projects).success, false)
})

test('rejects excessive collection sizes', () => {
  const payload = baseWorkspace()
  payload.tasks = Array.from({ length: 2001 }, (_, i) => ({ id: `task-${i}`, title: 'Task' }))
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('rejects unsupported preference keys', () => {
  const payload = baseWorkspace()
  payload.preferences.isAdmin = true
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('registration schema normalizes by trimming and validates password length', () => {
  assert.equal(registerSchema.safeParse({ name: '  Ali  ', email: 'ali@example.com', password: 'long-enough-password' }).success, true)
  assert.equal(registerSchema.safeParse({ name: 'A', email: 'not-an-email', password: 'short' }).success, false)
})

test('login schema rejects unexpected fields', () => {
  assert.equal(loginSchema.safeParse({ email: 'ali@example.com', password: 'secret123', role: 'admin' }).success, false)
})


test('rejects malformed due dates', () => {
  const payload = baseWorkspace()
  payload.tasks[0].dueDate = 'not-a-date'
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('rejects passwords exceeding bcrypt UTF-8 byte limit', () => {
  const result = registerSchema.safeParse({
    name: 'Ali',
    email: 'ali@example.com',
    password: '😀'.repeat(19),
  })
  assert.equal(result.success, false)
})

test('accepts empty due dates and ISO timestamps', () => {
  const payload = baseWorkspace()
  payload.tasks[0].dueDate = ''
  payload.tasks[0].createdAt = '2026-10-19T10:00:00.000Z'
  assert.equal(workspaceSchema.safeParse(payload).success, true)
})


test('rejects impossible calendar dates', () => {
  const payload = baseWorkspace()
  payload.tasks[0].dueDate = '2026-02-31'
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('accepts nullable activity references and strips unexpected nested fields', () => {
  const payload = baseWorkspace()
  payload.activities[0].taskId = null
  payload.activities[0].projectId = null
  payload.tasks[0].unexpectedAdminFlag = true
  payload.tasks[0].comments = [{ body: 'Looks good', unexpected: 'drop-me' }]
  const result = workspaceSchema.safeParse(payload)
  assert.equal(result.success, true)
  assert.equal('unexpectedAdminFlag' in result.data.tasks[0], false)
  assert.equal('unexpected' in result.data.tasks[0].comments[0], false)
})

test('rejects malformed non-string activity references', () => {
  const payload = baseWorkspace()
  payload.activities[0].taskId = 123
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})


test('rejects duplicate comment IDs within a task', () => {
  const payload = baseWorkspace()
  payload.tasks[0].comments = [
    { id: 'comment-1', body: 'First' },
    { id: 'comment-1', body: 'Second' },
  ]
  assert.equal(workspaceSchema.safeParse(payload).success, false)
})

test('rejects duplicate activity IDs and empty activity messages', () => {
  const duplicate = baseWorkspace()
  duplicate.activities.push({ ...duplicate.activities[0] })
  assert.equal(workspaceSchema.safeParse(duplicate).success, false)

  const emptyMessage = baseWorkspace()
  emptyMessage.activities[0].message = '   '
  assert.equal(workspaceSchema.safeParse(emptyMessage).success, false)
})


test('rejects impossible ISO calendar dates with time components', () => {
  for (const value of ['2026-02-30T10:00:00.000Z', '2026-04-31T23:59:59Z']) {
    const payload = baseWorkspace()
    payload.tasks[0].dueDate = value
    assert.equal(workspaceSchema.safeParse(payload).success, false, value)
  }
})
