import test from 'node:test'
import assert from 'node:assert/strict'
import { readApiResponse } from '../src/utils/apiResponse.js'

test('reads a valid JSON API response', async () => {
  const response = new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
  assert.deepEqual(await readApiResponse(response), { ok: true })
})

test('reads structured JSON media types ending in +json', async () => {
  const response = new Response(JSON.stringify({ message: 'invalid input' }), {
    status: 400,
    headers: { 'content-type': 'application/problem+json' },
  })
  assert.deepEqual(await readApiResponse(response), { message: 'invalid input' })
})

test('returns an empty object for no-content and empty responses', async () => {
  assert.deepEqual(await readApiResponse(new Response(null, { status: 204 })), {})
  assert.deepEqual(await readApiResponse(new Response(null, { status: 205 })), {})
  assert.deepEqual(await readApiResponse(new Response('', { status: 200 })), {})
})

test('does not silently swallow malformed JSON from the API', async () => {
  const response = new Response('{invalid', {
    status: 502,
    headers: { 'content-type': 'application/json' },
  })
  await assert.rejects(readApiResponse(response), (error) => {
    assert.match(error.message, /invalid JSON response/i)
    assert.equal(error.status, 502)
    return true
  })
})

test('reports unexpected non-JSON success responses instead of empty success', async () => {
  const response = new Response('<html>proxy login</html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  })
  await assert.rejects(readApiResponse(response), (error) => {
    assert.match(error.message, /unexpected non-JSON response/i)
    assert.equal(error.status, 200)
    return true
  })
})

test('preserves a useful message for non-JSON HTTP errors', async () => {
  const response = new Response('<html>Bad Gateway</html>', {
    status: 502,
    headers: { 'content-type': 'text/html' },
  })
  assert.deepEqual(await readApiResponse(response), {
    message: 'The server returned a non-JSON error response (502).',
  })
})
