import test from 'node:test'
import assert from 'node:assert/strict'
import { validateWorkspaceBackup } from '../src/utils/backup.js'

const validBackup = () => ({
  app: 'FlowForge',
  formatVersion: 1,
  exportedAt: '2026-10-19T12:00:00.000Z',
  tasks: [{ id: 'task-1', title: 'Ship dashboard', description: '', projectId: 'project-1', status: 'in-progress', priority: 'high', dueDate: '', labels: [], comments: [], assignee: 'Ali', createdAt: '2026-10-19T12:00:00.000Z', updatedAt: '2026-10-19T12:00:00.000Z' }],
  projects: [{ id: 'project-1', name: 'Website', description: '', color: 'blue', dueDate: '', owner: 'Ali', createdAt: '2026-10-19T12:00:00.000Z' }],
  activities: [{ id: 'activity-1', message: 'Created task', type: 'task.created', createdAt: '2026-10-19T12:00:00.000Z' }],
  preferences: { theme: 'dark', weekStartsOn: 'monday', compactMode: false, animations: true, showCompletedTasks: true, defaultTaskView: 'board' },
})

test('accepts and normalizes a valid FlowForge backup', () => {
  const result = validateWorkspaceBackup(validBackup())
  assert.equal(result.valid, true)
  assert.equal(result.workspace.preferences.theme, 'dark')
  assert.equal(result.workspace.tasks[0].title, 'Ship dashboard')
})

test('rejects unknown backup versions and malformed payloads', () => {
  assert.equal(validateWorkspaceBackup({ app: 'Other', formatVersion: 1 }).valid, false)
  const backup = validBackup()
  backup.formatVersion = 99
  assert.equal(validateWorkspaceBackup(backup).valid, false)
})

test('rejects duplicate task IDs and broken project references', () => {
  const duplicate = validBackup()
  duplicate.tasks.push({ ...duplicate.tasks[0] })
  assert.match(validateWorkspaceBackup(duplicate).message, /duplicate task IDs/i)
  const brokenReference = validBackup()
  brokenReference.tasks[0].projectId = 'missing-project'
  assert.match(validateWorkspaceBackup(brokenReference).message, /project that does not exist/i)
})

test('rejects invalid status, dates and preferences', () => {
  const badStatus = validBackup()
  badStatus.tasks[0].status = 'magic'
  assert.equal(validateWorkspaceBackup(badStatus).valid, false)
  const badDate = validBackup()
  badDate.tasks[0].dueDate = '2026-02-31'
  assert.equal(validateWorkspaceBackup(badDate).valid, false)
  const badPreferences = validBackup()
  badPreferences.preferences.isAdmin = true
  assert.equal(validateWorkspaceBackup(badPreferences).valid, false)
})

test('rejects malformed project references and malformed comment metadata', () => {
  const invalidReference = validBackup()
  invalidReference.tasks[0].projectId = { id: 'project-1' }
  assert.equal(validateWorkspaceBackup(invalidReference).valid, false)

  const invalidComment = validBackup()
  invalidComment.tasks[0].comments = [{ id: 'comment-1', author: 42, body: 'Looks good', createdAt: '' }]
  assert.equal(validateWorkspaceBackup(invalidComment).valid, false)
})

test('rejects duplicate comment and activity IDs', () => {
  const duplicateComments = validBackup()
  duplicateComments.tasks[0].comments = [
    { id: 'comment-1', author: 'Ali', body: 'First' },
    { id: 'comment-1', author: 'Ali', body: 'Second' },
  ]
  assert.match(validateWorkspaceBackup(duplicateComments).message, /duplicate comment IDs/i)

  const duplicateActivities = validBackup()
  duplicateActivities.activities.push({ ...duplicateActivities.activities[0] })
  assert.match(validateWorkspaceBackup(duplicateActivities).message, /duplicate activity IDs/i)
})

test('rejects activity collections above the documented limit', () => {
  const oversized = validBackup()
  oversized.activities = Array.from({ length: 1001 }, (_, index) => ({ id: `activity-${index}`, message: 'Updated task' }))
  assert.match(validateWorkspaceBackup(oversized).message, /1,000-activity limit/i)
})

test('rejects malformed activity metadata', () => {
  const invalid = validBackup()
  invalid.activities[0].taskId = 42
  assert.equal(validateWorkspaceBackup(invalid).valid, false)
})


test('accepts nullable activity references used by unassigned tasks', () => {
  const backup = validBackup()
  backup.activities[0].projectId = null
  backup.activities[0].taskId = null
  assert.equal(validateWorkspaceBackup(backup).valid, true)
})


test('strips unknown fields and normalizes imported labels and text', () => {
  const backup = validBackup()
  backup.tasks[0].admin = true
  backup.tasks[0].title = '  Ship dashboard  '
  backup.tasks[0].labels = [' urgent ', 'urgent']
  backup.tasks[0].comments = [{ id: 'comment-1', body: '  Looks good  ', author: ' Ali ', internalFlag: true }]
  backup.projects[0].unexpected = 'discard me'
  backup.activities[0].debug = { token: 'never keep this' }

  const result = validateWorkspaceBackup(backup)
  assert.equal(result.valid, true)
  assert.equal(result.workspace.tasks[0].admin, undefined)
  assert.equal(result.workspace.tasks[0].title, 'Ship dashboard')
  assert.deepEqual(result.workspace.tasks[0].labels, ['urgent'])
  assert.equal(result.workspace.tasks[0].comments[0].body, 'Looks good')
  assert.equal(result.workspace.tasks[0].comments[0].author, 'Ali')
  assert.equal(result.workspace.tasks[0].comments[0].internalFlag, undefined)
  assert.equal(result.workspace.projects[0].unexpected, undefined)
  assert.equal(result.workspace.activities[0].debug, undefined)
})


test('rejects impossible calendar dates even when an ISO time is attached', () => {
  for (const value of ['2026-02-30T10:00:00.000Z', '2026-04-31T23:59:59Z']) {
    const backup = validBackup()
    backup.tasks[0].dueDate = value
    assert.equal(validateWorkspaceBackup(backup).valid, false, value)
  }
})
