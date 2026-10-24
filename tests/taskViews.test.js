import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesQuickView, matchesTaskSearch } from '../src/utils/taskViews.js'

const now = new Date('2026-10-21T12:00:00')
const task = (overrides = {}) => ({ status: 'todo', dueDate: '', ...overrides })

test('quick view all includes any valid task', () => {
  assert.equal(matchesQuickView(task(), 'all', now), true)
})

test('due soon includes today and the next seven days, but excludes past and distant dates', () => {
  assert.equal(matchesQuickView(task({ dueDate: '2026-10-21' }), 'due-soon', now), true)
  assert.equal(matchesQuickView(task({ dueDate: '2026-10-28' }), 'due-soon', now), true)
  assert.equal(matchesQuickView(task({ dueDate: '2026-10-20' }), 'due-soon', now), false)
  assert.equal(matchesQuickView(task({ dueDate: '2026-10-29' }), 'due-soon', now), false)
})

test('due soon excludes completed tasks and invalid dates', () => {
  assert.equal(matchesQuickView(task({ status: 'done', dueDate: '2026-10-22' }), 'due-soon', now), false)
  assert.equal(matchesQuickView(task({ dueDate: 'not-a-date' }), 'due-soon', now), false)
})

test('overdue excludes completed tasks', () => {
  assert.equal(matchesQuickView(task({ dueDate: '2026-10-20' }), 'overdue', now), true)
  assert.equal(matchesQuickView(task({ status: 'done', dueDate: '2026-10-20' }), 'overdue', now), false)
})

test('completed quick view only includes completed tasks', () => {
  assert.equal(matchesQuickView(task({ status: 'done' }), 'completed', now), true)
  assert.equal(matchesQuickView(task({ status: 'todo' }), 'completed', now), false)
})


test('overdue quick view ignores malformed and impossible calendar dates', () => {
  assert.equal(matchesQuickView(task({ dueDate: 'not-a-date' }), 'overdue', now), false)
  assert.equal(matchesQuickView(task({ dueDate: '2026-02-30' }), 'overdue', now), false)
  assert.equal(matchesQuickView(task({ dueDate: '2026-1-02' }), 'overdue', now), false)
})


test('task search matches related project names and task metadata case-insensitively', () => {
  const searchableTask = task({
    title: 'Build dashboard',
    description: 'Polish the responsive layout',
    assignee: 'Zeeshan Ahmad',
    status: 'in-progress',
    priority: 'urgent',
    dueDate: '2026-10-25',
    labels: ['Frontend', 'Accessibility'],
  })
  assert.equal(matchesTaskSearch(searchableTask, '  WEBSITE  ', 'Website Redesign'), true)
  assert.equal(matchesTaskSearch(searchableTask, 'zeeshan'), true)
  assert.equal(matchesTaskSearch(searchableTask, 'ACCESSIBILITY'), true)
  assert.equal(matchesTaskSearch(searchableTask, 'urgent'), true)
  assert.equal(matchesTaskSearch(searchableTask, 'no match', 'Website Redesign'), false)
  assert.equal(matchesTaskSearch(searchableTask, '  '), true)
})

test('task search safely handles missing optional fields and malformed records', () => {
  assert.equal(matchesTaskSearch({ title: 'Minimal task' }, 'minimal'), true)
  assert.equal(matchesTaskSearch(null, 'task'), false)
})
