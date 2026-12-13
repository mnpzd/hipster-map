import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './index.css'
import { AuthProvider, useAuth } from './context/AuthContext'
import App from './App'
import { LoginPage } from './components/LoginPage'

function AppWithAuth() {
  const authCtx = useAuth()
  // key="login-page" prevents unmount/remount on status change
  if (authCtx.status === 'authenticated') {
    return <App />
  }
  return <LoginPage key="login-page" initialStatus={authCtx.status} />
}

// Not using StrictMode — it double-mounts in dev, which resets all React state.
// Since LoginPage's email state is lost on remount, StrictMode breaks email persistence.
createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <AppWithAuth />
  </AuthProvider>,
)
