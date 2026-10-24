import 'dotenv/config'
import { createApp } from './app.js'
import mongoose from 'mongoose'
import { connectDatabase } from './config/db.js'
import { createGracefulShutdown } from './utils/gracefulShutdown.js'

const port = Number(process.env.PORT || 5000)
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set to a random secret with at least 32 characters.')
  process.exit(1)
}
try {
  await connectDatabase()
  const server = createApp().listen(port, () => console.log(`FlowForge API listening on http://localhost:${port}`))
  const shutdown = createGracefulShutdown({ server, disconnect: () => mongoose.disconnect() })
  process.once('SIGINT', () => { void shutdown('SIGINT') })
  process.once('SIGTERM', () => { void shutdown('SIGTERM') })
} catch (error) {
  console.error('Failed to start FlowForge API:', error.message)
  process.exit(1)
}
