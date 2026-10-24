import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { apiRequest, clearToken, getSavedToken, saveToken } from './api'
import { useWorkspaceStore } from '../../store/workspaceStore'
import { AuthProvider } from './AuthContext'

const fieldStyle = { width: '100%', boxSizing: 'border-box', border: '1px solid #d9deea', borderRadius: 10, padding: '12px 13px', fontSize: 14, outline: 'none', background: '#fff', color: '#172033' }

const EMPTY_PREFERENCES = {
  theme: 'light', weekStartsOn: 'monday', compactMode: false,
  animations: true, showCompletedTasks: true, defaultTaskView: 'list',
}

function resetWorkspaceStore() {
  useWorkspaceStore.setState({ tasks: [], projects: [], activities: [], preferences: { ...EMPTY_PREFERENCES } })
}

export default function AuthGate({ children }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verificationPending, setVerificationPending] = useState(false)
  const [verificationCode, setVerificationCode] = useState('')
  const [passwordStrength, setPasswordStrength] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [syncStatus, setSyncStatus] = useState('Saved')
  const syncing = useRef(false)
  const syncInFlight = useRef(false)
  const syncPending = useRef(false)
  const timer = useRef(null)

  const hydrate = useCallback(async (token) => {
    const me = await apiRequest('/auth/me', { token })
    const result = await apiRequest('/workspace', { token })
    const workspace = result.workspace
    // The authenticated server workspace is the source of truth. Never fall back
    // to another account's persisted browser data when server collections are empty.
    useWorkspaceStore.setState({
      tasks: Array.isArray(workspace.tasks) ? workspace.tasks : [],
      projects: Array.isArray(workspace.projects) ? workspace.projects : [],
      activities: Array.isArray(workspace.activities) ? workspace.activities : [],
      preferences: {
        theme: 'light', weekStartsOn: 'monday', compactMode: false,
        animations: true, showCompletedTasks: true, defaultTaskView: 'list',
        ...(workspace.preferences || {}),
      },
    })
    setSyncStatus('Saved')
    setUser(me.user)
  }, [])

  useEffect(() => {
    let active = true
    const token = getSavedToken()
    if (!token) { setReady(true); return () => { active = false } }
    hydrate(token).catch((err) => {
      // Ignore stale effects (React StrictMode can mount this effect twice).
      // An expired token is removed, but transient API failures preserve it.
      if (!active) return
      if (err?.status === 401) {
        clearToken()
        // Clear stale account data only when the server has rejected this session.
        // On a temporary network/database outage, preserve local state until the
        // authenticated server workspace can be loaded successfully.
        resetWorkspaceStore()
      }
      setUser(null)
      setError(err?.status === 401
        ? 'Your session expired. Please sign in again.'
        : 'Could not verify your saved session. Your local data has been preserved; check the API connection and try again.')
    }).finally(() => { if (active) setReady(true) })
    return () => { active = false }
  }, [hydrate])

  // Keep tabs consistent when the user signs out in another tab. The storage
  // event is intentionally limited to token removal; token changes are not
  // silently trusted without a fresh /auth/me and workspace hydration.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== 'flowforge-token' || event.newValue !== null) return
      clearTimeout(timer.current)
      syncing.current = false
      syncPending.current = false
      clearToken()
      resetWorkspaceStore()
      setUser(null)
      setMode('login')
      setPassword('')
      setSyncStatus('Saved')
      setError('You were signed out in another tab.')
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const syncWorkspace = useCallback(async () => {
    if (syncInFlight.current) {
      syncPending.current = true
      return
    }
    const token = getSavedToken()
    if (!token || !syncing.current) return

    syncInFlight.current = true
    setSyncStatus('Saving…')
    try {
      do {
        syncPending.current = false
        const { tasks, projects, activities, preferences } = useWorkspaceStore.getState()
        await apiRequest('/workspace', {
          method: 'PUT',
          token,
          body: { tasks, projects, activities, preferences },
        })
      } while (syncPending.current && syncing.current && getSavedToken() === token)
      if (syncing.current && getSavedToken() === token) setSyncStatus('Saved')
    } catch (err) {
      setSyncStatus('Sync failed — changes may not be saved')
      console.error('Workspace sync failed:', err.message)
    } finally {
      syncInFlight.current = false
    }
  }, [])

  useEffect(() => {
    if (!user || !getSavedToken()) return undefined
    syncing.current = true
    const unsubscribe = useWorkspaceStore.subscribe((state, previous) => {
      if (!syncing.current) return
      if (state.tasks === previous.tasks && state.projects === previous.projects && state.activities === previous.activities && state.preferences === previous.preferences) return
      clearTimeout(timer.current)
      setSyncStatus('Saving…')
      timer.current = setTimeout(() => { void syncWorkspace() }, 700)
    })
    return () => {
      syncing.current = false
      syncPending.current = false
      clearTimeout(timer.current)
      unsubscribe()
    }
  }, [user, syncWorkspace])

  async function retrySync() {
    syncPending.current = true
    await syncWorkspace()
  }

  async function submit(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true)
    let sessionTokenSaved = false
    try {
      if (verificationPending) {
        await apiRequest('/auth/verify-email', { method: 'POST', body: { email, code: verificationCode } })
        setVerificationPending(false); setVerificationCode(''); setMode('login'); setPassword('')
        setNotice('Email verified and registration successful. Please sign in with your new account.')
        return
      }
      const payload = mode === 'register' ? { name, email, password } : { email, password }
      const result = await apiRequest(`/auth/${mode}`, { method: 'POST', body: payload })
      if (mode === 'register' && result.requiresVerification) { setVerificationPending(true); setNotice('Verification code sent to your email. Enter the six-digit code below.'); return }
      saveToken(result.token)
      sessionTokenSaved = true
      await hydrate(result.token)
    } catch (err) {
      // If authentication succeeded but workspace hydration failed because the
      // API/database briefly became unavailable, keep the token so a refresh or
      // retry can recover the session instead of forcing another login.
      if (!sessionTokenSaved) {
        clearToken()
        resetWorkspaceStore()
      }
      setUser(null)
      setNotice('')
      setError(sessionTokenSaved
        ? 'Your account was authenticated, but the workspace could not load. Your session is preserved; refresh the page after checking the API connection.'
        : (err.message || 'Could not sign in.'))
    }
    finally { setBusy(false); setReady(true) }
  }

  function signOut() {
    clearToken()
    clearTimeout(timer.current)
    syncing.current = false
    syncPending.current = false
    resetWorkspaceStore()
    setSyncStatus('Saved')
    setUser(null)
    setMode('login')
    setPassword('')
  }
  if (!ready) return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'Inter, system-ui', color: '#34405a' }}>Loading your FlowForge workspace…</div>
  const strength = password.length === 0 ? '' : password.length < 8 ? 'Weak' : (/[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password) ? 'Strong' : password.length >= 12 && /[A-Za-z]/.test(password) && /\d/.test(password) ? 'Good' : 'Medium')
  if (user) return <AuthProvider value={{ user, syncStatus, signOut, retrySync, updateUser: setUser }}><div className="min-h-screen">{children}</div></AuthProvider>

  return <main style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(360px, 480px)', background: '#f5f7fc', fontFamily: 'Inter, ui-sans-serif, system-ui', color: '#182238' }}>
    <section style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 'clamp(28px,6vw,76px)', background: 'radial-gradient(circle at 18% 10%, #394f99 0, transparent 36%), linear-gradient(145deg,#121a31,#202d54 70%,#303e70)', color: 'white' }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 750, letterSpacing: '-.04em', fontSize: 23 }}><span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 12, background: '#ffffff19', border: '1px solid #ffffff24' }}><Activity size={23}/></span>FlowForge</div>
      <div style={{ maxWidth: 560, padding: '70px 0' }}><div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, border: '1px solid #ffffff35', background: '#ffffff0c', padding: '8px 12px', borderRadius: 99, fontSize: 12, color: '#dce5ff' }}><Sparkles size={14}/> YOUR WORK, IN FLOW</div><h1 style={{ fontSize: 'clamp(38px,5vw,68px)', lineHeight: 1.04, letterSpacing: '-.055em', margin: '24px 0 18px' }}>Make meaningful work move forward.</h1><p style={{ color: '#c0cbe6', lineHeight: 1.8, fontSize: 16, maxWidth: 470 }}>One calm workspace for projects, priorities and progress. Keep your team aligned and your next step clear.</p><div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 32, color: '#e3e9fa', fontSize: 13 }}><span>✓ Project planning</span><span>✓ Focused task boards</span><span>✓ Secure accounts</span></div></div>
      <div style={{ color: '#aebada', fontSize: 12 }}>FlowForge · Full-stack project workspace</div>
    </section>
    <section style={{ display: 'grid', placeItems: 'center', padding: '32px 24px' }}><div style={{ width: '100%', maxWidth: 390 }}>

      <div style={{ marginBottom: 28 }}><div style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', background: '#e8edff', color: '#405bd3', borderRadius: 15, marginBottom: 22 }}><LockKeyhole size={23}/></div><h2 style={{ fontSize: 30, letterSpacing: '-.04em', margin: '0 0 9px' }}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p style={{ color: '#707b91', margin: 0, lineHeight: 1.6, fontSize: 14 }}>{mode === 'login' ? 'Sign in to continue to your workspace.' : 'Start organizing your work in one place.'}</p></div>
      <form onSubmit={submit} style={{ display: 'grid', gap: 15 }}>
        {mode === 'register' && !verificationPending && <label style={{ display: 'grid', gap: 7, fontSize: 13, fontWeight: 600 }}>Full name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" style={fieldStyle}/></label>}
        {!verificationPending && <label style={{ display: 'grid', gap: 7, fontSize: 13, fontWeight: 600 }}>Email address<span style={{ position: 'relative' }}><Mail size={16} style={{ position: 'absolute', top: 13, left: 12, color: '#8b96ab' }}/><input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={{ ...fieldStyle, paddingLeft: 38 }}/></span></label>}
        {!verificationPending && <label style={{ display: 'grid', gap: 7, fontSize: 13, fontWeight: 600 }}>Password<span style={{ position: 'relative' }}><LockKeyhole size={16} style={{ position: 'absolute', top: 13, left: 12, color: '#8b96ab' }}/><input required minLength={mode === 'register' ? 8 : 1} maxLength={72} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'} style={{ ...fieldStyle, paddingLeft: 38, paddingRight: 42 }}/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((v) => !v)} style={{ position: 'absolute', right: 10, top: 10, border: 0, background: 'transparent', color: '#7b869a', cursor: 'pointer' }}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>{mode === 'register' && password.length > 0 && <span style={{ fontSize: 11, color: strength === 'Weak' ? '#dc2626' : strength === 'Strong' ? '#15803d' : '#b7791f' }}>Password strength: {strength}. Use 8+ characters with uppercase, lowercase, number and symbol.</span>}</label>}
        {verificationPending && <label style={{ display: 'grid', gap: 7, fontSize: 13, fontWeight: 600 }}>Email verification code sent to {email}<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit code" style={{ ...fieldStyle, letterSpacing: '.3em', textAlign: 'center' }}/></label>}
        {notice && <div role="status" style={{ color: '#166534', background: '#ecfdf3', border: '1px solid #bbf7d0', padding: '10px 12px', borderRadius: 9, fontSize: 13 }}>{notice}</div>}
        {error && <div role="alert" style={{ color: '#b42318', background: '#fff0ef', border: '1px solid #ffd4d0', padding: '10px 12px', borderRadius: 9, fontSize: 13 }}>{error}</div>}
        <button disabled={busy} type="submit" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 9, border: 0, borderRadius: 10, background: busy ? '#7886d8' : '#405bd3', color: 'white', padding: '13px 16px', fontWeight: 650, fontSize: 14, cursor: busy ? 'wait' : 'pointer', marginTop: 4 }}>{busy ? 'Please wait…' : verificationPending ? 'Verify email' : mode === 'login' ? 'Sign in' : 'Create account'} {!busy && <ArrowRight size={17}/>}</button>
      </form>
      <p style={{ textAlign: 'center', fontSize: 13, color: '#737e93', marginTop: 22 }}>{verificationPending ? 'Already have a code?' : mode === 'login' ? "Don't have an account?" : 'Already have an account?'} <button onClick={() => { setVerificationPending(false); setMode(mode === 'login' ? 'register' : 'login'); setError(''); setNotice('') }} style={{ color: '#405bd3', background: 'none', border: 0, fontWeight: 700, cursor: 'pointer' }}>{verificationPending ? 'Back to sign in' : mode === 'login' ? 'Create one' : 'Sign in'}</button></p>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, color: '#8b95a8', fontSize: 11, marginTop: 30 }}><ShieldCheck size={14}/> Passwords are hashed; workspace data is account-scoped.</div>
    </div></section>
    <style>{'@media(max-width:760px){main{grid-template-columns:1fr!important} main>section:first-child{display:none!important}}'}</style>
  </main>
}
