import { PRIORITY_LABELS, STATUS_LABELS } from './workspace.js'

// Prefix spreadsheet formula-leading text so exported task content is inert when
// opened in Excel/LibreOffice. CSV quoting alone does not prevent formula execution.
const neutralizeFormula = (value) => {
  const text = String(value ?? '')
  return /^[\t\r\n ]*[=+@-]/.test(text) ? `'${text}` : text
}

const escapeCell = (value) => `"${neutralizeFormula(value).replace(/"/g, '""')}"`

/** Serialize the supplied task collection as RFC-4180-style CSV with UTF-8 BOM. */
export function serializeTasksToCsv(tasks, projects = []) {
  const projectNames = new Map(projects.map((project) => [project.id, project.name]))
  const columns = [
    ['Task', (task) => task.title],
    ['Description', (task) => task.description],
    ['Project', (task) => projectNames.get(task.projectId) || ''],
    ['Status', (task) => STATUS_LABELS[task.status] || task.status],
    ['Priority', (task) => PRIORITY_LABELS[task.priority] || task.priority],
    ['Due date', (task) => task.dueDate || ''],
    ['Assignee', (task) => task.assignee || ''],
    ['Labels', (task) => (task.labels || []).join(', ')],
  ]
  const rows = [
    columns.map(([label]) => escapeCell(label)).join(','),
    ...tasks.map((task) => columns.map(([, getValue]) => escapeCell(getValue(task))).join(',')),
  ]
  return `\uFEFF${rows.join('\r\n')}`
}
