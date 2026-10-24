
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  SEED_ACTIVITIES,
  SEED_PROJECTS,
  SEED_TASKS,
} from '../data/seedData'
import { createId, TASK_STATUSES, TASK_PRIORITIES } from '../utils/workspace'

const clone = (value) => JSON.parse(JSON.stringify(value))

const makeActivity = (type, message, extra = {}) => ({
  id: createId('activity'),
  type,
  message,
  ...extra,
  createdAt: new Date().toISOString(),
})

const initialData = () => ({
  tasks: clone(SEED_TASKS),
  projects: clone(SEED_PROJECTS),
  activities: clone(SEED_ACTIVITIES),
  preferences: {
    theme: 'light',
    weekStartsOn: 'monday',
    compactMode: false,
    animations: true,
    showCompletedTasks: true,
    defaultTaskView: 'list',
  },
})

function normalizeTask(input, existing = {}) {
  return {
    ...existing,
    ...input,
    id: existing.id || input.id || createId('task'),
    projectId: input.projectId ?? existing.projectId ?? null,
    title: String(input.title ?? existing.title ?? '').trim(),
    description: String(
      input.description ?? existing.description ?? '',
    ).trim(),
    status: TASK_STATUSES.includes(input.status)
      ? input.status
      : existing.status || 'todo',
    priority: TASK_PRIORITIES.includes(input.priority)
      ? input.priority
      : existing.priority || 'medium',
    dueDate: input.dueDate ?? existing.dueDate ?? '',
    labels: Array.isArray(input.labels)
      ? [...new Set(input.labels.map(String).map((label) => label.trim()).filter(Boolean))]
      : [...(existing.labels || [])],
    assignee: input.assignee ?? existing.assignee ?? 'Zeeshan',
    comments: existing.comments ? [...existing.comments] : [],
    createdAt: existing.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

function normalizeProject(input, existing = {}) {
  return {
    ...existing,
    ...input,
    id: existing.id || input.id || createId('project'),
    name: String(input.name ?? existing.name ?? '').trim(),
    description: String(
      input.description ?? existing.description ?? '',
    ).trim(),
    color: input.color ?? existing.color ?? 'green',
    dueDate: input.dueDate ?? existing.dueDate ?? '',
    owner: input.owner ?? existing.owner ?? 'Zeeshan',
    createdAt: existing.createdAt || new Date().toISOString(),
  }
}

export const useWorkspaceStore = create()(
  persist(
    (set, get) => ({
      ...initialData(),

      // --------------------
      // Task actions
      // --------------------

      createTask: (input) => {
        const task = normalizeTask(input)

        if (!task.title) {
          throw new Error('Task title is required.')
        }

        if (
          task.projectId &&
          !get().projects.some((project) => project.id === task.projectId)
        ) {
          throw new Error('Selected project does not exist.')
        }

        const activity = makeActivity(
          'task.created',
          `Created "${task.title}"`,
          { taskId: task.id, projectId: task.projectId },
        )

        set((state) => ({
          tasks: [task, ...state.tasks],
          activities: [activity, ...state.activities],
        }))

        return task
      },

      updateTask: (taskId, changes) => {
        const current = get().tasks.find((task) => task.id === taskId)

        if (!current) {
          throw new Error('Task not found.')
        }

        if (
          changes.projectId &&
          !get().projects.some((project) => project.id === changes.projectId)
        ) {
          throw new Error('Selected project does not exist.')
        }

        const task = normalizeTask(
          { ...current, ...changes, id: current.id },
          current,
        )

        if (!task.title) {
          throw new Error('Task title is required.')
        }

        const statusChanged = task.status !== current.status
        const activity = makeActivity(
          statusChanged ? 'task.status_changed' : 'task.updated',
          statusChanged
            ? `Moved "${task.title}" to ${task.status}`
            : `Updated "${task.title}"`,
          { taskId, projectId: task.projectId },
        )

        set((state) => ({
          tasks: state.tasks.map((item) =>
            item.id === taskId ? task : item,
          ),
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return task
      },

      setTaskStatus: (taskId, status) => {
        if (!TASK_STATUSES.includes(status)) {
          throw new Error('Invalid task status.')
        }

        return get().updateTask(taskId, { status })
      },

      duplicateTask: (taskId) => {
        const original = get().tasks.find((task) => task.id === taskId)

        if (!original) {
          throw new Error('Task not found.')
        }

        const task = {
          ...clone(original),
          id: createId('task'),
          title: `${original.title} (Copy)`,
          status: 'todo',
          comments: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        const activity = makeActivity(
          'task.duplicated',
          `Duplicated "${original.title}"`,
          { taskId: task.id, projectId: task.projectId },
        )

        set((state) => ({
          tasks: [task, ...state.tasks],
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return task
      },

      deleteTask: (taskId) => {
        const task = get().tasks.find((item) => item.id === taskId)

        if (!task) {
          return false
        }

        const activity = makeActivity(
          'task.deleted',
          `Deleted "${task.title}"`,
          { taskId, projectId: task.projectId },
        )

        set((state) => ({
          tasks: state.tasks.filter((item) => item.id !== taskId),
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return true
      },

      restoreDeletedTask: (snapshot) => {
        if (!snapshot || typeof snapshot !== 'object' || !snapshot.id || !String(snapshot.title || '').trim()) {
          throw new Error('A valid deleted task snapshot is required.')
        }
        if (get().tasks.some((task) => task.id === snapshot.id)) {
          throw new Error('This task already exists and cannot be restored twice.')
        }
        if (snapshot.projectId && !get().projects.some((project) => project.id === snapshot.projectId)) {
          throw new Error('The original project no longer exists, so this task cannot be restored.')
        }
        const restored = { ...clone(snapshot), updatedAt: new Date().toISOString() }
        const activity = makeActivity('task.restored', `Restored "${restored.title}"`, {
          taskId: restored.id,
          projectId: restored.projectId,
        })
        set((state) => ({
          tasks: [restored, ...state.tasks],
          activities: [activity, ...state.activities].slice(0, 200),
        }))
        return restored
      },

      restoreDeletedTasks: (snapshots) => {
        if (!Array.isArray(snapshots) || snapshots.length === 0) {
          throw new Error('Choose at least one task to restore.')
        }
        const state = get()
        const snapshotIds = new Set()
        for (const snapshot of snapshots) {
          if (!snapshot || typeof snapshot !== 'object' || !snapshot.id || !String(snapshot.title || '').trim()) {
            throw new Error('One or more deleted task snapshots are invalid.')
          }
          if (snapshotIds.has(snapshot.id) || state.tasks.some((task) => task.id === snapshot.id)) {
            throw new Error('A task already exists or appears more than once in this restore. No tasks were restored.')
          }
          if (snapshot.projectId && !state.projects.some((project) => project.id === snapshot.projectId)) {
            throw new Error(`The original project for "${snapshot.title}" no longer exists. No tasks were restored.`)
          }
          snapshotIds.add(snapshot.id)
        }
        const restored = snapshots.map((snapshot) => ({
          ...clone(snapshot),
          updatedAt: new Date().toISOString(),
        }))
        const activities = restored.map((task) => makeActivity('task.restored', `Restored "${task.title}"`, {
          taskId: task.id,
          projectId: task.projectId,
        }))
        set((current) => ({
          tasks: [...restored, ...current.tasks],
          activities: [...activities, ...current.activities].slice(0, 200),
        }))
        return restored
      },

      // --------------------
      // Project actions
      // --------------------

      createProject: (input) => {
        const project = normalizeProject(input)

        if (!project.name) {
          throw new Error('Project name is required.')
        }

        const activity = makeActivity(
          'project.created',
          `Created project "${project.name}"`,
          { projectId: project.id },
        )

        set((state) => ({
          projects: [project, ...state.projects],
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return project
      },

      updateProject: (projectId, changes) => {
        const current = get().projects.find(
          (project) => project.id === projectId,
        )

        if (!current) {
          throw new Error('Project not found.')
        }

        const project = normalizeProject(
          { ...current, ...changes, id: current.id },
          current,
        )

        if (!project.name) {
          throw new Error('Project name is required.')
        }

        const activity = makeActivity(
          'project.updated',
          `Updated project "${project.name}"`,
          { projectId },
        )

        set((state) => ({
          projects: state.projects.map((item) =>
            item.id === projectId ? project : item,
          ),
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return project
      },

      duplicateProject: (projectId) => {
        const original = get().projects.find(
          (project) => project.id === projectId,
        )

        if (!original) {
          throw new Error('Project not found.')
        }

        const project = {
          ...clone(original),
          id: createId('project'),
          name: `${original.name} (Copy)`,
          createdAt: new Date().toISOString(),
        }

        const activity = makeActivity(
          'project.duplicated',
          `Duplicated project "${original.name}"`,
          { projectId: project.id },
        )

        set((state) => ({
          projects: [project, ...state.projects],
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return project
      },

      deleteProject: (projectId) => {
        const project = get().projects.find(
          (item) => item.id === projectId,
        )

        if (!project) {
          return false
        }

        const activity = makeActivity(
          'project.deleted',
          `Deleted project "${project.name}"`,
          { projectId },
        )

        set((state) => ({
          projects: state.projects.filter(
            (item) => item.id !== projectId,
          ),
          // Keep tasks; detach them rather than silently deleting work.
          tasks: state.tasks.map((task) =>
            task.projectId === projectId
              ? { ...task, projectId: null, updatedAt: new Date().toISOString() }
              : task,
          ),
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return true
      },

      // --------------------
      // Comments and labels
      // --------------------

      addComment: (taskId, body, author = 'Zeeshan') => {
        const text = String(body || '').trim()

        if (!text) {
          throw new Error('Comment cannot be empty.')
        }

        const task = get().tasks.find((item) => item.id === taskId)

        if (!task) {
          throw new Error('Task not found.')
        }

        const comment = {
          id: createId('comment'),
          author,
          body: text,
          createdAt: new Date().toISOString(),
        }

        const activity = makeActivity(
          'task.comment_added',
          `Added a comment to "${task.title}"`,
          { taskId, projectId: task.projectId },
        )

        set((state) => ({
          tasks: state.tasks.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  comments: [...item.comments, comment],
                  updatedAt: new Date().toISOString(),
                }
              : item,
          ),
          activities: [activity, ...state.activities].slice(0, 200),
        }))

        return comment
      },

      addLabel: (taskId, label) => {
        const text = String(label || '').trim()

        if (!text) {
          throw new Error('Label cannot be empty.')
        }

        const task = get().tasks.find((item) => item.id === taskId)

        if (!task) {
          throw new Error('Task not found.')
        }

        if (task.labels.includes(text)) {
          return task
        }

        return get().updateTask(taskId, {
          labels: [...task.labels, text],
        })
      },

      removeLabel: (taskId, label) => {
        const task = get().tasks.find((item) => item.id === taskId)

        if (!task) {
          throw new Error('Task not found.')
        }

        return get().updateTask(taskId, {
          labels: task.labels.filter((item) => item !== label),
        })
      },

      // --------------------
      // Preferences and demo
      // --------------------

      updatePreferences: (changes) => {
        const allowedKeys = ['theme', 'weekStartsOn', 'compactMode', 'animations', 'showCompletedTasks', 'defaultTaskView']
        const safeChanges = Object.fromEntries(
          Object.entries(changes).filter(([key, value]) => {
            if (!allowedKeys.includes(key)) return false
            if (key === 'theme') return value === 'light' || value === 'dark'
            if (key === 'defaultTaskView') return ['list', 'board', 'calendar'].includes(value)
            if (['compactMode', 'animations', 'showCompletedTasks'].includes(key)) return typeof value === 'boolean'
            if (key === 'weekStartsOn') return value === 'monday' || value === 'sunday'
            return false
          }),
        )

        set((state) => ({
          preferences: { ...state.preferences, ...safeChanges },
        }))
      },

      replaceWorkspace: (workspace) => {
        // Replace all workspace collections together so subscribers never see a
        // partially imported backup. Validation is performed before this action.
        set({
          tasks: clone(workspace.tasks),
          projects: clone(workspace.projects),
          activities: clone(workspace.activities),
          preferences: { ...initialData().preferences, ...clone(workspace.preferences) },
        })
      },

      resetDemoData: () => {
        set(initialData())
      },
    }),
    {
      name: 'flowforge-workspace-v1',
      version: 2,
      migrate: (persistedState) => {
        const saved = persistedState || {}
        const mergeById = (seed, current) => {
          const existing = Array.isArray(current) ? current : []
          const ids = new Set(existing.map((item) => item.id))
          return [...existing, ...seed.filter((item) => !ids.has(item.id))]
        }
        return {
          ...saved,
          projects: mergeById(SEED_PROJECTS, saved.projects),
          tasks: mergeById(SEED_TASKS, saved.tasks),
          activities: mergeById(SEED_ACTIVITIES, saved.activities),
          preferences: { ...initialData().preferences, ...(saved.preferences || {}) },
        }
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        tasks: state.tasks,
        projects: state.projects,
        activities: state.activities,
        preferences: state.preferences,
      }),
    },
  ),
)
