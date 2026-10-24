import { RouterProvider } from 'react-router-dom'
import { router } from './app/routes'
import ToastViewport from './components/ui/ToastViewport'
import AuthGate from './features/auth/AuthGate'

export default function App() {
  return (
    <AuthGate>
      <RouterProvider router={router} />
      <ToastViewport />
    </AuthGate>
  )
}
