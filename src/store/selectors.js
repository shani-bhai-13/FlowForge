
import { getProjectProgress, getTaskCounts } from '../utils/workspace'

export const selectTaskById = (state, taskId) =>
  state.tasks.find((task) => task.id === taskId) || null

export const selectProjectById = (state, projectId) =>
  state.projects.find((project) => project.id === projectId) || null

export const selectTasksByProject = (state, projectId) =>
  state.tasks.filter((task) => task.projectId === projectId)

export const selectTasksByStatus = (state, status) =>
  state.tasks.filter((task) => task.status === status)

export const selectProjectProgress = (state, projectId) =>
  getProjectProgress(projectId, state.tasks)

export const selectProjectSummary = (state, projectId) => {
  const tasks = selectTasksByProject(state, projectId)

  return {
    ...getTaskCounts(tasks),
    progress: getProjectProgress(projectId, state.tasks),
  }
}

export const selectRecentActivities = (state, limit = 10) =>
  state.activities.slice(0, limit)

export const selectTasksDueOn = (state, date) =>
  state.tasks.filter(
    (task) => task.dueDate === date && task.status !== 'done',
  )
