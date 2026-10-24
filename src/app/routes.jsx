
import { createBrowserRouter, Navigate } from 'react-router-dom'

import AppLayout from '../components/layout/AppLayout'
import DashboardPage from '../pages/DashboardPage'
import TasksPage from '../pages/TasksPage'
import TaskDetailsPage from '../pages/TaskDetailsPage'
import ProjectsPage from '../pages/ProjectsPage'
import NotFoundPage from '../pages/NotFoundPage'
import BoardPage from '../pages/BoardPage'
import CalendarPage from '../pages/CalendarPage'
import ActivityPage from '../pages/ActivityPage'
import SettingsPage from '../pages/SettingsPage'
import FocusPage from '../pages/FocusPage'
import AccountPage from '../pages/AccountPage'
import { useWorkspaceStore } from '../store/workspaceStore'




function WorkspaceHomeRedirect() {
  const defaultTaskView = useWorkspaceStore(
    (state) => state.preferences?.defaultTaskView || 'list',
  )

  const destinations = {
    list: '/tasks',
    board: '/board',
    calendar: '/calendar',
  }

  return <Navigate to={destinations[defaultTaskView] || '/tasks'} replace />
}



export const router = createBrowserRouter([
    {
        path: '/',
        element: <AppLayout />,
        children: [
            { index: true, element: <WorkspaceHomeRedirect /> },
            {
                path: 'dashboard',
                element: <DashboardPage />,
            },
            {
                path: 'tasks',
                element: <TasksPage />,
            },
            {
                path: 'tasks/:taskId',
                element: <TaskDetailsPage />,
            },
            {
                path: 'projects',
                element: <ProjectsPage />,
            },
            {
                path: 'board',
                element: <BoardPage />,
            },
            {
                path: 'calendar',
                element: <CalendarPage />,
            },
            {
                path: 'activity',
                element: <ActivityPage />,
            },
            { path: 'settings', element: <SettingsPage /> },
            { path: 'account', element: <AccountPage /> },
            { path: 'focus', element: <FocusPage /> },
            {
                path: '*',
                element: <NotFoundPage />,
            },
        ],
    },
])
