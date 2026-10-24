import { useRef, useState } from 'react'
import { Camera, UserRound, Mail, ShieldCheck, Save } from 'lucide-react'
import { useAuth } from '../features/auth/AuthContext'
import { apiRequest, getSavedToken } from '../features/auth/api'

export default function AccountPage() {
  const auth = useAuth()
  const [name, setName] = useState(auth.user.name || '')
  const [avatar, setAvatar] = useState(auth.user.avatar || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  async function chooseImage(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return }
    if (file.size > 5 * 1024 * 1024) { setError('Choose an image smaller than 5 MB.'); return }
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(reader.result); reader.readAsDataURL(file)
      })
      const image = await new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = data })
      const canvas = document.createElement('canvas'); const scale = Math.min(1, 320 / Math.max(image.width, image.height)); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      const compressed = canvas.toDataURL('image/jpeg', 0.78)
      if (compressed.length > 680000) throw new Error('That image could not be compressed enough. Try a smaller image.')
      setAvatar(compressed); setError(''); setMessage('Photo selected. Save changes to update your profile.')
    } catch (err) { setError(err.message || 'Could not read that image.') }
    event.target.value = ''
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const result = await apiRequest('/auth/me', { method: 'PATCH', token: getSavedToken(), body: { name, avatar } })
      auth.updateUser(result.user); setMessage('Your account has been updated.')
    } catch (err) { setError(err.message || 'Could not update your account.') }
    finally { setBusy(false) }
  }
  return <div className="mx-auto max-w-3xl space-y-6">
    <div><p className="text-xs font-bold uppercase tracking-[.18em]" style={{ color: 'var(--accent)' }}>Personal settings</p><h1 className="mt-2 text-3xl font-bold">My account</h1><p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>Manage your profile and account details.</p></div>
    <form onSubmit={save} className="overflow-hidden rounded-2xl border" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
      <div className="flex flex-col items-center gap-4 border-b p-6 sm:flex-row sm:p-8" style={{ borderColor: 'var(--border)' }}>
        <div className="account-profile-avatar">{avatar ? <img src={avatar} alt="Profile" /> : <UserRound size={34} />}</div>
        <div className="flex-1 text-center sm:text-left"><h2 className="font-semibold">Profile photo</h2><p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>Shown in the header and your account menu.</p></div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={chooseImage} />
        <button type="button" className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: 'var(--border)' }} onClick={() => fileRef.current?.click()}><Camera size={16} /> Change photo</button>
      </div>
      <div className="grid gap-5 p-6 sm:p-8">
        <label className="grid gap-2 text-sm font-semibold">Full name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border px-3 py-3 font-normal" style={{ borderColor: 'var(--border)', background: 'var(--input-bg)', color: 'var(--app-text)' }} /></label>
        <div className="grid gap-2 text-sm font-semibold">Email address<div className="flex items-center gap-3 rounded-xl border px-3 py-3 font-normal" style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }}><Mail size={17} style={{ color: 'var(--text-muted)' }} /><span className="min-w-0 break-all">{auth.user.email}</span><span className="ml-auto shrink-0" title="Email account"><ShieldCheck size={17} style={{ color: '#16a34a' }} /></span></div><span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>Email address is read-only.</span></div>
        {error && <p role="alert" className="rounded-xl p-3 text-sm" style={{ color: '#b42318', background: '#fff0ef' }}>{error}</p>}{message && <p role="status" className="rounded-xl p-3 text-sm" style={{ color: 'var(--accent-strong)', background: 'var(--accent-soft)' }}>{message}</p>}
        <div><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white disabled:opacity-60" style={{ background: 'var(--accent)' }}><Save size={16} />{busy ? 'Saving…' : 'Save changes'}</button></div>
      </div>
    </form>
  </div>
}
