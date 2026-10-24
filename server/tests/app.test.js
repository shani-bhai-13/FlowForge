import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

let server
let baseUrl

before(async () => {
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
})

test('health endpoint reports API and database readiness', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  const body = await response.json()
  assert.ok([200, 503].includes(response.status))
  assert.ok(['ok', 'not_ready'].includes(body.status))
  assert.ok(['connected', 'disconnected'].includes(body.database))
  assert.equal(body.service, 'flowforge-api')
})

test('unknown API paths return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/does-not-exist`)
  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { message: 'Route not found.' })
})

test('malformed JSON returns a clear 400 response', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  })
  assert.equal(response.status, 400)
  assert.deepEqual(await response.json(), { message: 'Request body must contain valid JSON.' })
})

test('security headers are applied to API responses', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.ok(response.headers.get('x-content-type-options'))
  assert.equal(response.headers.get('x-powered-by'), null)
})


test('private API responses disable browser and intermediary caching', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('pragma'), 'no-cache')
})
