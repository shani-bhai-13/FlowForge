import test from 'node:test'
import assert from 'node:assert/strict'
import { createId, getProjectProgress, getTaskCounts, isTaskOverdue } from '../src/utils/workspace.js'

test('createId produces prefixed unique identifiers', () => {
  const first = createId('task')
  const second = createId('task')
  assert.ok(first.startsWith('task-'))
  assert.notEqual(first, second)
})

test('project progress handles empty and completed projects', () => {
  assert.equal(getProjectProgress('p1', []), 0)
  assert.equal(getProjectProgress('p1', [{ projectId: 'p1', status: 'done' }, { projectId: 'p1', status: 'todo' }]), 50)
})

test('task counts group statuses and overdue tasks correctly', () => {
  const tasks = [
    { status: 'backlog' },
    { status: 'todo', dueDate: '2020-01-01' },
    { status: 'in-progress', dueDate: '2020-01-01' },
    { status: 'done', dueDate: '2020-01-01' },
  ]
  const counts = getTaskCounts(tasks)
  assert.equal(counts.total, 4)
  assert.equal(counts.backlog, 1)
  assert.equal(counts.todo, 1)
  assert.equal(counts.inProgress, 1)
  assert.equal(counts.completed, 1)
  assert.equal(counts.overdue, 2)
})

test('isTaskOverdue excludes completed tasks and future due dates', () => {
  assert.equal(isTaskOverdue({ dueDate: '2026-01-01', status: 'todo' }, '2026-01-02'), true)
  assert.equal(isTaskOverdue({ dueDate: '2026-01-01', status: 'done' }, '2026-01-02'), false)
  assert.equal(isTaskOverdue({ dueDate: '2026-01-03', status: 'todo' }, '2026-01-02'), false)
})
