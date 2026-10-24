import test from 'node:test'
import assert from 'node:assert/strict'
import { serializeTasksToCsv } from '../src/utils/csv.js'

test('exports tasks with UTF-8 BOM, headings, and project names', () => {
  const csv = serializeTasksToCsv([
    { title: 'Build dashboard', description: 'Main view', projectId: 'p1', status: 'todo', priority: 'high', dueDate: '2026-10-25', assignee: 'Zeeshan', labels: ['UI', 'Frontend'] },
  ], [{ id: 'p1', name: 'FlowForge' }])
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes('"Task","Description","Project"'))
  assert.ok(csv.includes('"Build dashboard","Main view","FlowForge"'))
  assert.ok(csv.includes('"UI, Frontend"'))
})

test('escapes embedded quotes and line breaks safely', () => {
  const csv = serializeTasksToCsv([{ title: 'Say "hello"', description: 'Line one\nLine two', status: 'todo', priority: 'medium', labels: [] }])
  assert.ok(csv.includes('"Say ""hello"""'))
  assert.ok(csv.includes('"Line one\nLine two"'))
})

test('exports empty task lists with headers only', () => {
  const csv = serializeTasksToCsv([])
  assert.equal(csv.split('\r\n').length, 1)
  assert.ok(csv.includes('"Task"'))
})


test('neutralizes spreadsheet formula payloads in user-controlled cells', () => {
  const csv = serializeTasksToCsv([
    { title: '=HYPERLINK("https://example.invalid","click")', description: '  @SUM(1,2)', assignee: '+cmd', dueDate: '-2+3', status: 'todo', priority: 'medium', labels: [] },
  ])
  assert.ok(csv.includes("\"'=HYPERLINK(\"\"https://example.invalid\"\",\"\"click\"\")\""))
  assert.ok(csv.includes("\"'  @SUM(1,2)\""))
  assert.ok(csv.includes("\"'+cmd\""))
  assert.ok(csv.includes("\"'-2+3\""))
})


test('resolves project names efficiently and safely for unassigned or unknown projects', () => {
  const csv = serializeTasksToCsv([
    { title: 'Linked', projectId: 'p1', status: 'todo', priority: 'low' },
    { title: 'Unassigned', projectId: null, status: 'todo', priority: 'low' },
    { title: 'Missing project', projectId: 'missing', status: 'todo', priority: 'low' },
  ], [{ id: 'p1', name: 'Website' }])
  assert.ok(csv.includes('"Linked"'))
  assert.ok(csv.includes('"Website"'))
  assert.ok(csv.includes('"Unassigned"'))
  assert.ok(csv.includes('"Missing project"'))
})
