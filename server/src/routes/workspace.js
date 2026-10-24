import { Router } from 'express'
import { workspaceSchema } from '../utils/validation.js'
import Workspace from '../models/Workspace.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)
const safeWorkspace = (doc) => ({ tasks: doc.tasks, projects: doc.projects, activities: doc.activities, preferences: doc.preferences })

router.get('/', async (req, res, next) => {
  try {
    // An upsert avoids the ordinary find-then-create race when the same account
    // opens multiple tabs at once. The unique user index remains the final guard.
    let doc
    try {
      doc = await Workspace.findOneAndUpdate(
        { user: req.user._id },
        { $setOnInsert: { user: req.user._id } },
        { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true },
      ).lean()
    } catch (error) {
      // A concurrent upsert can still win the unique-index race on some MongoDB
      // versions; recover by reading the row that the other request created.
      if (error?.code !== 11000) throw error
      doc = await Workspace.findOne({ user: req.user._id }).lean()
      if (!doc) throw error
    }
    res.set('Cache-Control', 'no-store')
    res.json({ workspace: safeWorkspace(doc) })
  } catch (error) { next(error) }
})
router.put('/', async (req, res, next) => {
  try {
    const parsed = workspaceSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Workspace payload is invalid or exceeds size limits.', issues: parsed.error.issues.map(({ path, message }) => ({ path: path.join('.'), message })) })
    const workspace = await Workspace.findOneAndUpdate(
      { user: req.user._id }, { $set: parsed.data, $setOnInsert: { user: req.user._id } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean()
    res.set('Cache-Control', 'no-store')
    res.json({ workspace: safeWorkspace(workspace) })
  } catch (error) { next(error) }
})
export default router
