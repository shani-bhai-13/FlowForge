import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import authRoutes from './routes/auth.js'
import workspaceRoutes from './routes/workspace.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((v) => v.trim())
  app.use(cors({ origin: origins, credentials: false }))
  // API responses contain private account/workspace data and must not be cached.
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    res.set('Pragma', 'no-cache')
    next()
  })
  app.use(express.json({ limit: '5mb', strict: true }))
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }))
  app.get('/api/health', (_req, res) => {
    const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    const ready = database === 'connected'
    return res.status(ready ? 200 : 503).json({
      status: ready ? 'ok' : 'not_ready',
      service: 'flowforge-api',
      database,
      timestamp: new Date().toISOString(),
    })
  })
  app.use('/api/auth', authRoutes)
  app.use('/api/workspace', workspaceRoutes)
  app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }))
  app.use((error, _req, res, _next) => {
    if (process.env.NODE_ENV !== 'production') console.error(error)
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Request body must contain valid JSON.' })
    }
    if (error?.type === 'entity.too.large') {
      return res.status(413).json({ message: 'Request body exceeds the 5 MB limit.' })
    }
    return res.status(500).json({ message: 'Unexpected server error.' })
  })
  return app
}
