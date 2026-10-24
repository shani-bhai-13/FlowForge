/**
 * Close the HTTP listener before disconnecting MongoDB. The factory keeps the
 * lifecycle logic injectable so it can be tested without starting a real API.
 */
export function createGracefulShutdown({
  server,
  disconnect,
  logger = console,
  timeoutMs = 10_000,
  exit = (code) => { process.exitCode = code },
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let shutdownPromise

  return function gracefulShutdown(signal = 'SIGTERM') {
    if (shutdownPromise) return shutdownPromise

    shutdownPromise = new Promise((resolve) => {
      logger.info(`Received ${signal}; shutting down FlowForge API gracefully.`)
      const timeout = setTimer(() => {
        logger.error(`Graceful shutdown exceeded ${timeoutMs} ms; forcing exit.`)
        exit(1)
        resolve(false)
      }, timeoutMs)
      timeout.unref?.()

      server.close(async (serverError) => {
        try {
          if (serverError) throw serverError
          await disconnect()
          logger.info('FlowForge API shutdown complete.')
          exit(0)
          resolve(true)
        } catch (error) {
          logger.error('FlowForge API shutdown failed:', error)
          exit(1)
          resolve(false)
        } finally {
          clearTimer(timeout)
        }
      })
    })

    return shutdownPromise
  }
}
