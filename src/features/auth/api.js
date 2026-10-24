import { readApiResponse } from '../../utils/apiResponse'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '')
const REQUEST_TIMEOUT_MS = 15000

export async function apiRequest(path, { method = 'GET', body, token, signal, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const controller = new AbortController()
  let timedOut = false
  const abortFromCaller = () => controller.abort(signal?.reason)
  if (signal?.aborted) abortFromCaller()
  else signal?.addEventListener('abort', abortFromCaller, { once: true })
  const timeout = setTimeout(() => { timedOut = true; controller.abort() }, timeoutMs)

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
      cache: 'no-store',
    })

    // Keep the timeout active while reading the response body too. Fetch can
    // resolve headers before a slow or stalled response body has arrived.
    const data = await readApiResponse(response)
    if (!response.ok) {
      const message = typeof data.message === 'string' ? data.message : `Request failed (${response.status})`
      const error = new Error(message)
      error.status = response.status
      error.data = data
      throw error
    }
    return data
  } catch (error) {
    if (timedOut) throw new Error('The FlowForge API request timed out. Check your connection and try again.')
    if (signal?.aborted || error?.name === 'AbortError') throw new Error('Request cancelled.')
    if (Number.isInteger(error?.status)) throw error
    throw new Error('Cannot reach the FlowForge API. Check that the backend is running and VITE_API_URL is correct.')
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abortFromCaller)
  }
}

// Storage can throw in restricted/private browsing contexts. Keep the app from
// crashing and fail closed: if a token cannot be persisted, the user can retry.
export const getSavedToken = () => {
  try { return localStorage.getItem('flowforge-token') } catch { return null }
}
export const saveToken = (token) => {
  try { localStorage.setItem('flowforge-token', token) }
  catch { throw new Error('Your browser blocked session storage. Enable site storage and try again.') }
}
export const clearToken = () => {
  try { localStorage.removeItem('flowforge-token') } catch { /* Storage may be disabled by browser policy. */ }
}
