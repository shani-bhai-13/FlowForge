import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ message: 'Authentication required.' })

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'flowforge-api',
      audience: 'flowforge-client',
      algorithms: ['HS256'],
    })
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session.' })
  }

  try {
    const user = await User.findById(payload.sub).select('_id name email role avatar')
    if (!user) return res.status(401).json({ message: 'Session is no longer valid.' })
    req.user = user
    return next()
  } catch (error) {
    // Database outages are server errors, not authentication failures.
    return next(error)
  }
}
