/**
 * Read an API response without silently treating malformed or unexpected
 * successful responses as an empty success.
 *
 * Error responses with a non-JSON body are represented as a message object so
 * the caller can still preserve the real HTTP status (401/404/502, etc.).
 */
export async function readApiResponse(response) {
  if (response.status === 204 || response.status === 205) return {}

  const contentType = response.headers?.get?.('content-type') || ''
  const isJson = /(?:application\/json|[\w.+-]+\/[\w.+-]+\+json)(?:\s*;|$)/i.test(contentType)

  if (isJson) {
    try {
      return await response.json()
    } catch {
      const error = new Error('The server returned an invalid JSON response. Please try again.')
      error.status = response.status
      throw error
    }
  }

  let body = ''
  try {
    body = await response.text()
  } catch {
    const error = new Error('The server response could not be read. Please try again.')
    error.status = response.status
    throw error
  }

  if (!body.trim()) return {}

  // Preserve HTTP errors so apiRequest can report the correct status instead
  // of misclassifying an HTML proxy/error page as a network failure.
  if (!response.ok) {
    return { message: `The server returned a non-JSON error response (${response.status}).` }
  }

  const error = new Error('The server returned an unexpected non-JSON response. Please check the API URL and try again.')
  error.status = response.status
  throw error
}
