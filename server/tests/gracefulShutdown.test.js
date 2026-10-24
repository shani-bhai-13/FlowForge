import test from 'node:test'
import assert from 'node:assert/strict'
import { createGracefulShutdown } from '../src/utils/gracefulShutdown.js'

function setup({ closeError = null, disconnectError = null } = {}) {
  let closeCalls = 0
  let disconnectCalls = 0
  const exits = []
  const logs = []
  const timers = []
  const server = {
    close(callback) {
      closeCalls += 1
      callback(closeError)
    },
  }
  const shutdown = createGracefulShutdown({
    server,
    disconnect: async () => {
      disconnectCalls += 1
      if (disconnectError) throw disconnectError
    },
    logger: {
      info: (...args) => logs.push(['info', ...args]),
      error: (...args) => logs.push(['error', ...args]),
    },
    exit: (code) => exits.push(code),
    setTimer: (callback) => {
      const timer = { callback, unref() {} }
      timers.push(timer)
      return timer
    },
    clearTimer: (timer) => { timer.cleared = true },
  })
  return { shutdown, exits, logs, timers, get closeCalls() { return closeCalls }, get disconnectCalls() { return disconnectCalls } }
}

test('graceful shutdown closes the HTTP server and disconnects once', async () => {
  const state = setup()
  const first = state.shutdown('SIGTERM')
  const second = state.shutdown('SIGINT')
  assert.equal(first, second)
  assert.equal(await first, true)
  assert.equal(state.closeCalls, 1)
  assert.equal(state.disconnectCalls, 1)
  assert.deepEqual(state.exits, [0])
  assert.equal(state.timers[0].cleared, true)
})

test('shutdown exits unsuccessfully if the HTTP server cannot close', async () => {
  const state = setup({ closeError: new Error('close failed') })
  assert.equal(await state.shutdown('SIGTERM'), false)
  assert.equal(state.disconnectCalls, 0)
  assert.deepEqual(state.exits, [1])
})

test('shutdown exits unsuccessfully if the database disconnect fails', async () => {
  const state = setup({ disconnectError: new Error('database disconnect failed') })
  assert.equal(await state.shutdown('SIGTERM'), false)
  assert.equal(state.disconnectCalls, 1)
  assert.deepEqual(state.exits, [1])
})
