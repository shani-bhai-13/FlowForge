import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { registerSchema, loginSchema } from '../utils/validation.js'
import rateLimit from 'express-rate-limit'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import EmailVerification from '../models/EmailVerification.js'
import { createHash, randomInt } from 'node:crypto'

const router = Router()
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many authentication attempts. Try again later.' } })

function issueToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '2h', issuer: 'flowforge-api', audience: 'flowforge-client' })
}
function publicUser(user) { return { id: user._id.toString(), name: user.name, email: user.email, role: user.role, avatar: user.avatar || '' } }
const hashCode = (code) => createHash('sha256').update(code).digest('hex')
async function sendVerificationEmail(email, name, code) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Email verification is not configured on this server. Add RESEND_API_KEY and EMAIL_FROM to the backend environment.')
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email], subject: 'Your FlowForge verification code', html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#182238"><h2>Verify your FlowForge email</h2><p>Hello ${name.replace(/[&<>"']/g, '')}, use this code to finish creating your account:</p><p style="font-size:30px;letter-spacing:8px;font-weight:bold">${code}</p><p>This code expires in 10 minutes. If you did not request it, ignore this email.</p></div>` }) })
  if (!response.ok) throw new Error('We could not send the verification email. Check the email service configuration and try again.')
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Please check your name, email and password (minimum 8 characters).' })
    const { name, email, password } = parsed.data
    const normalizedEmail = email.toLowerCase()
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with this email already exists.' })
    const passwordHash = await bcrypt.hash(password, 12)
    const code = String(randomInt(0, 1000000)).padStart(6, '0')
    await EmailVerification.findOneAndUpdate({ email: normalizedEmail }, { name, passwordHash, codeHash: hashCode(code), expiresAt: new Date(Date.now() + 10 * 60 * 1000), attempts: 0 }, { upsert: true, new: true, setDefaultsOnInsert: true })
    try { await sendVerificationEmail(normalizedEmail, name, code) } catch (error) { await EmailVerification.deleteOne({ email: normalizedEmail }); return res.status(503).json({ message: error.message }) }
    return res.status(202).json({ message: 'Verification code sent. Check your email to finish registration.', requiresVerification: true, email: normalizedEmail })
  } catch (error) { if (error?.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' }); next(error) }
})

router.post('/verify-email', authLimiter, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : ''
    if (!/^\S+@\S+\.\S+$/.test(email) || !/^\d{6}$/.test(code)) return res.status(400).json({ message: 'Enter the email address and six-digit verification code.' })
    const pending = await EmailVerification.findOne({ email })
    if (!pending || pending.expiresAt <= new Date()) { if (pending) await pending.deleteOne(); return res.status(400).json({ message: 'The verification code expired. Please register again.' }) }
    if (pending.attempts >= 5) { await pending.deleteOne(); return res.status(429).json({ message: 'Too many incorrect codes. Please register again.' }) }
    if (pending.codeHash !== hashCode(code)) { pending.attempts += 1; await pending.save(); return res.status(400).json({ message: 'That verification code is incorrect.' }) }
    if (await User.exists({ email })) { await pending.deleteOne(); return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' }) }
    const user = await User.create({ name: pending.name, email, passwordHash: pending.passwordHash })
    await pending.deleteOne()
    return res.status(201).json({ message: 'Email verified. Registration successful. Please sign in.', verified: true })
  } catch (error) { next(error) }
})

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Enter a valid email and password.' })
    const user = await User.findOne({ email: parsed.data.email.toLowerCase() }).select('+passwordHash')
    const valid = user && await bcrypt.compare(parsed.data.password, user.passwordHash)
    if (!valid) return res.status(401).json({ message: 'Email or password is incorrect.' })
    return res.json({ token: issueToken(user), user: publicUser(user) })
  } catch (error) { next(error) }
})

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }))

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : req.user.name
    const avatar = typeof req.body?.avatar === 'string' ? req.body.avatar : req.user.avatar || ''
    if (name.length < 2 || name.length > 80) return res.status(400).json({ message: 'Name must contain 2 to 80 characters.' })
    if (avatar && (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(avatar) || avatar.length > 700000)) return res.status(400).json({ message: 'Choose a supported image smaller than 500 KB.' })
    req.user.name = name; req.user.avatar = avatar; await req.user.save()
    return res.json({ user: publicUser(req.user) })
  } catch (error) { next(error) }
})
export default router
